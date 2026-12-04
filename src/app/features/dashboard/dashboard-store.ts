import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest, debounceTime, distinctUntilChanged, map, startWith, Subject } from 'rxjs';
import { AccountsApi } from '../../core/api/accounts-api';
import { MarketApi } from '../../core/api/market-api';
import { UsersApi } from '../../core/api/users-api';
import { WorkQueueApi } from '../../core/api/work-queue-api';
import { Account } from '../../core/models/account.model';
import { Page } from '../../core/models/page.model';
import { WorkQueueItem } from '../../core/models/work-queue.model';
import { LOADING, LoadState, loadOn } from '../../core/state/load-state';
import { reloadable } from '../../core/state/reloadable';
import { AccountRowGroup, groupAccounts } from './account-groups';
import { AccountsView, parseAccountsView, toAccountQuery, toAccountsParams } from './accounts-view';

export interface WorkQueueRow extends WorkQueueItem {
  /** Originator's full name, or "Me" for the current user. */
  originator: string;
}

/** View changes that make the current page meaningless, so they go back to page 1. */
const RESETS_PAGE: readonly (keyof AccountsView)[] = [
  'search',
  'status',
  'appetite',
  'sort',
  'order',
  'pageSize',
];

const SEARCH_DEBOUNCE_MS = 300;

/**
 * State of the Dashboard page, provided by the page component, so it lives as long as
 * the page. The My accounts view (search, filters, sort, group, page) is kept in the URL
 * query params: they are the single source of truth, and every change is a navigation.
 */
@Injectable()
export class DashboardStore {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly accountsApi = inject(AccountsApi);
  private readonly usersApi = inject(UsersApi);
  private readonly workQueueApi = inject(WorkQueueApi);
  private readonly marketApi = inject(MarketApi);

  // --- My accounts -------------------------------------------------------------------

  private readonly view$ = this.route.queryParamMap.pipe(
    map(parseAccountsView),
    distinctUntilChanged(sameView),
  );
  readonly view = toSignal(this.view$, { requireSync: true });

  private readonly reloadAccounts$ = new Subject<void>();
  private readonly searchInput$ = new Subject<string>();

  /** The requested page; a new view cancels the request in flight (`switchMap`). */
  readonly accounts = toSignal(
    loadOn(combineLatest([this.view$, this.reloadAccounts$.pipe(startWith(undefined))]), ([view]) =>
      this.accountsApi.list(toAccountQuery(view)),
    ),
    { initialValue: LOADING },
  );

  /** The last loaded page, kept on screen while the next one loads. */
  readonly accountsPage = linkedSignal<LoadState<Page<Account>>, Page<Account> | null>({
    source: this.accounts,
    computation: (state, previous) => {
      if (state.status === 'ready') return state.data;
      return state.status === 'loading' ? (previous?.value ?? null) : null;
    },
  });

  readonly accountGroups = computed<AccountRowGroup[]>(() =>
    groupAccounts(this.accountsPage()?.items ?? [], this.view().group),
  );

  readonly pageCount = computed(() => {
    const page = this.accountsPage();
    return page ? Math.max(1, Math.ceil(page.total / this.view().pageSize)) : 1;
  });

  // --- Work queue, goals, market news --------------------------------------------------

  private readonly workQueue = reloadable(() =>
    combineLatest([this.workQueueApi.items$, this.usersApi.users$, this.usersApi.me$]).pipe(
      map(([items, users, me]) => {
        const names = new Map(users.map((user) => [user.id, `${user.firstName} ${user.lastName}`]));
        return items.map((item): WorkQueueRow => ({
          ...item,
          originator:
            item.originatorId === me.id ? 'Me' : (names.get(item.originatorId) ?? 'Unknown'),
        }));
      }),
    ),
  );
  readonly workQueueState = this.workQueue.state;
  readonly reloadWorkQueue = this.workQueue.reload;

  private readonly goals = reloadable(() => this.marketApi.portfolioGoals$);
  readonly goalsState = this.goals.state;
  readonly reloadGoals = this.goals.reload;

  private readonly news = reloadable(() => this.marketApi.news$);
  readonly newsState = this.news.state;
  readonly reloadNews = this.news.reload;

  constructor() {
    this.searchInput$
      .pipe(
        map((text) => text.trim()),
        debounceTime(SEARCH_DEBOUNCE_MS),
        takeUntilDestroyed(),
      )
      .subscribe((search) => {
        if (search !== this.view().search) this.updateView({ search }, true);
      });
  }

  /** Typed search text; applied to the URL once typing pauses. */
  search(text: string): void {
    this.searchInput$.next(text);
  }

  reloadAccounts(): void {
    this.reloadAccounts$.next();
  }

  /**
   * Applies a view change by navigating to new query params. Filter, sort and page size
   * changes return to page 1. `replaceUrl` keeps typing out of the browser history.
   */
  updateView(changes: Partial<AccountsView>, replaceUrl = false): void {
    const resetsPage = !('page' in changes) && RESETS_PAGE.some((key) => key in changes);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toAccountsParams(resetsPage ? { ...changes, page: 1 } : changes),
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }

  /** Clears search and filters, keeping sort, grouping and page size. */
  clearFilters(): void {
    this.updateView({ search: '', status: null, appetite: null });
  }
}

function sameView(a: AccountsView, b: AccountsView): boolean {
  return (Object.keys(a) as (keyof AccountsView)[]).every((key) => a[key] === b[key]);
}
