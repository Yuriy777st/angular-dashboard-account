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

  /** Ids for policies the server has not created yet: negative, so they never clash. */
  private nextTempId = -1;

  /**
   * Creates (no `id`) or updates a policy. When the list is on screen the change is
   * optimistic: the table shows it at once, the server's copy replaces it on success, and
   * a failure undoes only this change, so other saves made meanwhile survive. While the
   * list is loading or failed to load there is nothing to update optimistically: it
   * reloads once the server has saved the policy. Resolves when the server has answered,
   * so a form can show its saving state.
   */
  async savePolicy(draft: PolicyDraft, id?: number): Promise<SaveResult> {
    const list = dataOf(this.policies());
    const previous = id === undefined ? undefined : list?.find((policy) => policy.id === id);
    const optimistic: Policy = { ...draft, id: id ?? this.nextTempId-- };
    if (list) {
      this.setPolicies(
        id === undefined
          ? [...list, optimistic]
          : list.map((policy) => (policy === previous ? optimistic : policy)),
      );
    }

    try {
      const saved = await firstValueFrom(
        id === undefined ? this.policiesApi.create(draft) : this.policiesApi.update(id, draft),
      );
      // Not on screen, or a reload replaced it meanwhile: load the list the server has.
      if (!this.replacePolicy(optimistic, saved)) this.reloadPolicies();
      this.toaster.success(`Policy ${saved.policyNo} ${id === undefined ? 'added' : 'updated'}.`);
      return { ok: true, policy: saved };
    } catch (error) {
      this.replacePolicy(optimistic, previous);
      const message =
        error instanceof HttpErrorResponse ? httpErrorMessage(error) : 'The policy was not saved.';
      this.toaster.error(`${message} Changes were reverted.`);
      return { ok: false, message, status: error instanceof HttpErrorResponse ? error.status : 0 };
    }
  }

  /**
   * Marks a recommendation as applied, optimistically. The server stores the whole list,
   * so the requests go one at a time, and each one sends what the server has plus its own
   * change, never another change still waiting. A failure then reverts only this
   * recommendation, and the screen matches the server.
   */
  async applyRecommendation(recommendation: Recommendation): Promise<void> {
    if (!dataOf(this.winnability())) return;
    this.setApplied(recommendation.id, true);
    this.waitingRecommendations.add(recommendation.id);
    const send = () => this.sendRecommendation(recommendation);
    const sent = this.recommendationQueue.then(send);
    this.recommendationQueue = sent;
    await sent;
  }

  /** Changes shown on screen whose requests have not been sent yet. */
  private readonly waitingRecommendations = new Set<Recommendation['id']>();
  private recommendationQueue = Promise.resolve();

  private async sendRecommendation(recommendation: Recommendation): Promise<void> {
    this.waitingRecommendations.delete(recommendation.id);
    const current = dataOf(this.winnability());
    if (!current) return;
    const recommendations = current.recommendations.map((item) => {
      if (item.id === recommendation.id) return { ...item, applied: true };
      return this.waitingRecommendations.has(item.id) ? { ...item, applied: false } : item;
    });

    try {
      await firstValueFrom(
        this.accountsApi.updateRecommendations(current.accountId, recommendations),
      );
      this.toaster.success('Recommendation applied.');
    } catch (error) {
      this.setApplied(recommendation.id, recommendation.applied);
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

  /**
   * Puts `replacement` in place of an optimistic policy; `undefined` drops it (a policy
   * that was never created). Returns `false` when the policy is no longer on screen.
   */
  private replacePolicy(optimistic: Policy, replacement: Policy | undefined): boolean {
    const list = dataOf(this.policies());
    if (!list?.includes(optimistic)) return false;
    this.setPolicies(
      replacement === undefined
        ? list.filter((policy) => policy !== optimistic)
        : list.map((policy) => (policy === optimistic ? replacement : policy)),
    );
    return true;
  }

  private setApplied(id: Recommendation['id'], applied: boolean): void {
    const current = dataOf(this.winnability());
    if (!current) return;
    const recommendations = current.recommendations.map((item) =>
      item.id === id ? { ...item, applied } : item,
    );
    this.winnability.set({ status: 'ready', data: { ...current, recommendations } });
  }
}
