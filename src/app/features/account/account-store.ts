import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  combineLatest,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Observable,
  startWith,
  Subject,
} from 'rxjs';
import { AccountsApi } from '../../core/api/accounts-api';
import { PoliciesApi } from '../../core/api/policies-api';
import {
  exposureDistribution,
  marketAverage,
  premiumGrowth,
} from '../../core/domain/account-metrics';
import { httpErrorMessage } from '../../core/http/http-error-message';
import { Account } from '../../core/models/account.model';
import { Message } from '../../core/models/message.model';
import { Policy, PolicyDraft } from '../../core/models/policy.model';
import { Recommendation, Winnability } from '../../core/models/winnability.model';
import { Toaster } from '../../core/notifications/toaster';
import { Session } from '../../core/auth/session';
import { dataOf, LOADING, LoadState, loadOn } from '../../core/state/load-state';

/** Outcome of a save: the saved policy, or the server's reason for refusing it. */
export type SaveResult =
  | { ok: true; policy: Policy }
  | { ok: false; message: string; /** HTTP status, 0 if unknown. */ status: number };

/**
 * State of one account page, provided by the page component. The account itself comes
 * from the route resolver; policies, winnability and messages load per account, and
 * reload when the route moves to another account. Changes are optimistic: the screen
 * updates first and rolls back if the server refuses.
 */
@Injectable()
export class AccountStore {
  private readonly accountsApi = inject(AccountsApi);
  private readonly policiesApi = inject(PoliciesApi);
  private readonly toaster = inject(Toaster);
  private readonly session = inject(Session);

  /** Resolved by `accountResolver` on the parent route and inherited by the page route. */
  readonly account = toSignal(
    inject(ActivatedRoute).data.pipe(map((data) => data['account'] as Account)),
    { requireSync: true },
  );
  readonly canEdit = this.session.canEdit;

  private readonly accountId$ = toObservable(computed(() => this.account().id)).pipe(
    distinctUntilChanged(),
  );

  // --- Loading --------------------------------------------------------------------------

  private readonly reloadPolicies$ = new Subject<void>();
  private readonly reloadWinnability$ = new Subject<void>();
  private readonly reloadMessages$ = new Subject<void>();

  private perAccount<T>(reload$: Subject<void>, request: (id: number) => Observable<T>) {
    return toSignal(
      loadOn(combineLatest([this.accountId$, reload$.pipe(startWith(undefined))]), ([id]) =>
        request(id),
      ),
      { initialValue: LOADING },
    );
  }

  /** Writable copies of the loaded data, so optimistic changes can be applied and undone. */
  readonly policies = linkedSignal<LoadState<Policy[]>>(
    this.perAccount(this.reloadPolicies$, (id) => this.policiesApi.byAccount(id)),
  );
  readonly winnability = linkedSignal<LoadState<Winnability>>(
    this.perAccount(this.reloadWinnability$, (id) => this.accountsApi.winnability(id)),
  );
  readonly messages = linkedSignal<LoadState<Message[]>>(
    this.perAccount(this.reloadMessages$, (id) => this.accountsApi.messages(id)),
  );

  /** Accounts of the same segment, for the market average. */
  private readonly segmentAccounts = toSignal(
    loadOn(
      toObservable(computed(() => this.account().segment)).pipe(distinctUntilChanged()),
      (segment) => this.accountsApi.bySegment(segment),
    ),
    { initialValue: LOADING },
  );

  reloadPolicies(): void {
    this.reloadPolicies$.next();
  }
  reloadWinnability(): void {
    this.reloadWinnability$.next();
  }
  reloadMessages(): void {
    this.reloadMessages$.next();
  }

  // --- Client-side aggregations -----------------------------------------------------------

  private readonly policyList = computed(() => dataOf(this.policies()) ?? []);

  readonly exposure = computed(() => exposureDistribution(this.policyList()));
  readonly premiumGrowth = computed(() => premiumGrowth(this.policyList()));
  readonly marketAverage = computed(() => {
    const accounts = dataOf(this.segmentAccounts());
    return accounts ? marketAverage(accounts, this.account().segment) : null;
  });

  // --- Changes --------------------------------------------------------------------------

  /**
   * Creates (no `id`) or updates a policy optimistically: the table shows the change at
   * once, the server's copy replaces it on success, and a failure restores the previous
   * list. Resolves when the server has answered, so a form can show its saving state.
   */
  async savePolicy(draft: PolicyDraft, id?: number): Promise<SaveResult> {
    const before = this.policies();
    const list = dataOf(before) ?? [];
    const tempId = -Date.now();
    const optimistic: Policy = { ...draft, id: id ?? tempId };
    this.setPolicies(
      id === undefined
        ? [...list, optimistic]
        : list.map((policy) => (policy.id === id ? optimistic : policy)),
    );

    try {
      const saved = await firstValueFrom(
        id === undefined ? this.policiesApi.create(draft) : this.policiesApi.update(id, draft),
      );
      this.updatePolicyList((items) =>
        items.map((policy) => (policy.id === optimistic.id ? saved : policy)),
      );
      this.toaster.success(`Policy ${saved.policyNo} ${id === undefined ? 'added' : 'updated'}.`);
      return { ok: true, policy: saved };
    } catch (error) {
      this.policies.set(before);
      const message =
        error instanceof HttpErrorResponse ? httpErrorMessage(error) : 'The policy was not saved.';
      this.toaster.error(`${message} Changes were reverted.`);
      return { ok: false, message, status: error instanceof HttpErrorResponse ? error.status : 0 };
    }
  }

  /** Marks a recommendation as applied, optimistically; reverts and reports a failure. */
  async applyRecommendation(recommendation: Recommendation): Promise<void> {
    const before = this.winnability();
    const current = dataOf(before);
    if (!current) return;
    const recommendations = current.recommendations.map((item) =>
      item.id === recommendation.id ? { ...item, applied: true } : item,
    );
    this.winnability.set({ status: 'ready', data: { ...current, recommendations } });

    try {
      await firstValueFrom(
        this.accountsApi.updateRecommendations(current.accountId, recommendations),
      );
      this.toaster.success('Recommendation applied.');
    } catch (error) {
      this.winnability.set(before);
      const message =
        error instanceof HttpErrorResponse ? httpErrorMessage(error) : 'It was not applied.';
      this.toaster.error(`${message} The recommendation was not applied.`);
    }
  }

  /** Sends a reply; the message shows it, and is marked responded, once the server agrees. */
  async reply(message: Message, body: string): Promise<boolean> {
    try {
      const saved = await firstValueFrom(
        this.accountsApi.reply(message, {
          id: Date.now(),
          from: 'Me',
          sentAt: new Date().toISOString(),
          body,
        }),
      );
      const current = dataOf(this.messages()) ?? [];
      this.messages.set({
        status: 'ready',
        data: current.map((item) => (item.id === saved.id ? saved : item)),
      });
      this.toaster.success('Reply sent.');
      return true;
    } catch (error) {
      const text =
        error instanceof HttpErrorResponse ? httpErrorMessage(error) : 'The reply was not sent.';
      this.toaster.error(text);
      return false;
    }
  }

  private setPolicies(items: Policy[]): void {
    this.policies.set({ status: 'ready', data: items });
  }

  private updatePolicyList(update: (items: Policy[]) => Policy[]): void {
    this.setPolicies(update(dataOf(this.policies()) ?? []));
  }
}
