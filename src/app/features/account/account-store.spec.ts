import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { Policy, PolicyDraft } from '../../core/models/policy.model';
import { Recommendation, Winnability } from '../../core/models/winnability.model';
import { dataOf } from '../../core/state/load-state';
import { AccountStore } from './account-store';
import { ACCOUNT, POLICIES, WINNABILITY } from './testing/account-fixtures';

const POLICIES_URL = `/api/accounts/${ACCOUNT.id}/policies`;
const WINNABILITY_URL = `/api/winnability/${ACCOUNT.id}`;

const draft = (policyNo: string): PolicyDraft => ({
  accountId: ACCOUNT.id,
  policyNo,
  line: 'Marine Cargo',
  status: 'Active',
  effective: '2026-06-30',
  expiration: '2027-06-30',
  expiringTech: 1000,
  expiringPremium: 1000,
  renewalToTech: 1000,
  renewalTech: 1000,
  renewalPremium: 1000,
  lossRatio: null,
});

const serverError = { status: 500, statusText: 'Server Error' };

describe('AccountStore', () => {
  let store: AccountStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AccountStore,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { data: of({ account: ACCOUNT }) } },
      ],
    });
    store = TestBed.inject(AccountStore);
    http = TestBed.inject(HttpTestingController);
    // Start the loads; the tests answer the policies and winnability requests themselves.
    store.policies();
    store.winnability();
    TestBed.tick();
  });

  const policyNos = () => dataOf(store.policies())?.map((policy) => policy.policyNo);
  const loadPolicies = (policies: Policy[] = POLICIES) =>
    http.expectOne(POLICIES_URL).flush(structuredClone(policies));

  describe('savePolicy', () => {
    it('does not show a lone new policy while the list is still loading', async () => {
      const saved = store.savePolicy(draft('11112222'));
      expect(store.policies().status).toBe('loading');

      http.expectOne({ method: 'POST', url: '/api/policies' }).flush({
        ...draft('11112222'),
        id: 9001,
      });
      expect((await saved).ok).toBe(true);

      // The load in flight is replaced by a fresh one that includes the new policy.
      const requests = http.match(POLICIES_URL);
      expect(requests.map((request) => request.cancelled)).toEqual([true, false]);
      requests[1].flush([...structuredClone(POLICIES), { ...draft('11112222'), id: 9001 }]);
      expect(policyNos()).toHaveLength(POLICIES.length + 1);
    });

    it('keeps the load error when a save fails before the list loaded', async () => {
      http.expectOne(POLICIES_URL).flush(null, serverError);
      const saved = store.savePolicy(draft('11112222'));
      http.expectOne({ method: 'POST', url: '/api/policies' }).flush(null, serverError);

      expect((await saved).ok).toBe(false);
      expect(store.policies().status).toBe('error');
    });

    it('undoes only the failed save, keeping another one made meanwhile', async () => {
      loadPolicies();
      const first = store.savePolicy(draft('11112222'));
      const second = store.savePolicy(draft('33334444'));
      const [firstPost, secondPost] = http.match({ method: 'POST', url: '/api/policies' });

      secondPost.flush({ ...draft('33334444'), id: 9002 });
      await second;
      firstPost.flush(null, serverError);
      await first;

      expect(policyNos()).toEqual([...POLICIES.map((policy) => policy.policyNo), '33334444']);
    });

    it('restores the previous version of an edited policy on failure', async () => {
      loadPolicies();
      const saved = store.savePolicy({ ...draft('17030212'), line: 'Property' }, 5001);
      expect(dataOf(store.policies())?.[0].line).toBe('Property');

      http.expectOne({ method: 'PATCH', url: '/api/policies/5001' }).flush(null, serverError);
      await saved;

      expect(dataOf(store.policies())).toEqual(POLICIES);
    });
  });

  describe('applyRecommendation', () => {
    const recommendation = (id: number): Recommendation => ({
      id,
      title: `Recommendation ${id}`,
      description: '',
      applied: false,
    });
    const applied = () =>
      dataOf(store.winnability())?.recommendations.map((item) => [item.id, item.applied]);

    it('keeps a recommendation applied when another one fails', async () => {
      loadPolicies();
      const winnability: Winnability = {
        ...structuredClone(WINNABILITY),
        recommendations: [recommendation(1), recommendation(2)],
      };
      http.expectOne(WINNABILITY_URL).flush(winnability);

      const sentApplied = (request: TestRequest) =>
        (request.request.body as Pick<Winnability, 'recommendations'>).recommendations.map(
          (item) => [item.id, item.applied],
        );

      /** The next request, once the queue has sent it. */
      const nextPatch = () =>
        vi.waitFor(() => http.expectOne({ method: 'PATCH', url: WINNABILITY_URL }));

      const first = store.applyRecommendation(recommendation(1));
      const second = store.applyRecommendation(recommendation(2));
      expect(applied()).toEqual([
        [1, true],
        [2, true],
      ]);

      // One request at a time, each without the change still waiting behind it.
      const firstPatch = await nextPatch();
      expect(sentApplied(firstPatch)).toEqual([
        [1, true],
        [2, false],
      ]);
      firstPatch.flush(null, serverError);
      await first;

      const secondPatch = await nextPatch();
      expect(sentApplied(secondPatch)).toEqual([
        [1, false],
        [2, true],
      ]);
      secondPatch.flush(winnability);
      await second;

      expect(applied()).toEqual([
        [1, false],
        [2, true],
      ]);
    });
  });
});
