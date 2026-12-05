import { CdkMenu, CdkMenuGroup, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { DatePipe, LowerCasePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { lossRatioBand } from '../../../core/domain/loss-ratio';
import { AccountSortField, AccountStatus } from '../../../core/models/account.model';
import { RowArrowNav } from '../../../shared/directives/row-arrow-nav';
import { RowLink } from '../../../shared/directives/row-link';
import { Truncate } from '../../../shared/directives/truncate';
import { CompactCurrencyPipe } from '../../../shared/pipes/compact-currency-pipe';
import { Badge } from '../../../shared/ui/badge/badge';
import { Card } from '../../../shared/ui/card/card';
import { DotsRating } from '../../../shared/ui/dots-rating/dots-rating';
import { Icon } from '../../../shared/ui/icon/icon';
import { Paginator } from '../../../shared/ui/paginator/paginator';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import { StatusDot } from '../../../shared/ui/status-dot/status-dot';
import { LOSS_RATIO_TONE, Tone } from '../../../shared/ui/tone';
import { AccountActions } from '../account-actions/account-actions';
import { GROUP_LABELS } from '../account-groups';
import {
  ACCOUNT_GROUPS,
  ACCOUNT_STATUSES,
  AccountGroup,
  APPETITES,
  hasFilters,
  PAGE_SIZES,
} from '../accounts-view';
import { AccountsTableStore } from '../accounts-table-store';

interface Column {
  field: AccountSortField;
  label: string;
  /** Fixed width, px: columns must not jump when the rows change. */
  width: number;
  numeric?: boolean;
}

/** Table columns, in order; each one sorts by its field. */
const COLUMNS: readonly Column[] = [
  { field: 'name', label: 'Account name / Type', width: 245 },
  { field: 'line', label: 'Line', width: 170 },
  { field: 'broker', label: 'Broker', width: 145 },
  { field: 'renewalDate', label: 'Renewal date', width: 128 },
  { field: 'premium', label: 'Premium', width: 85, numeric: true },
  { field: 'ratedPremium', label: 'Rated premium', width: 135, numeric: true },
  { field: 'lossRatio', label: 'Loss ratio', width: 96 },
  { field: 'appetite', label: 'Appetite', width: 116 },
  { field: 'status', label: 'Status', width: 120 },
  { field: 'triage', label: 'Triage', width: 66 },
  { field: 'winnabilityScore', label: 'Winnability', width: 170 },
];

const STATUS_TONE: Record<AccountStatus, Tone> = {
  Active: 'success',
  'Under review': 'info',
  Pending: 'warning',
};

/**
 * Accounts table ("My accounts" on the Dashboard, the Accounts list): search, filter, sort,
 * group and paginate the accounts. All of that lives in the URL through its own
 * `AccountsTableStore`, so it survives a reload; the rows come from the API.
 */
@Component({
  selector: 'app-accounts-table',
  imports: [
    Card,
    Badge,
    StatusDot,
    DotsRating,
    Icon,
    Paginator,
    Skeleton,
    StateMessage,
    AccountActions,
    RouterLink,
    DatePipe,
    LowerCasePipe,
    CompactCurrencyPipe,
    RowArrowNav,
    Truncate,
    RowLink,
    CdkMenuTrigger,
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItemRadio,
  ],
  templateUrl: './accounts-table.html',
  styleUrl: './accounts-table.scss',
  providers: [AccountsTableStore],
})
export class AccountsTable {
  /** Card heading, e.g. "My accounts" on the Dashboard. */
  readonly heading = input('My accounts');
  readonly canEdit = input(true);
  /** "+ New" was pressed (creating accounts is out of scope for the demo). */
  readonly create = output();

  protected readonly store = inject(AccountsTableStore);
  protected readonly view = this.store.view;
  protected readonly state = this.store.accounts;
  protected readonly page = this.store.accountsPage;
  protected readonly groups = this.store.accountGroups;

  protected readonly columns = COLUMNS;
  protected readonly statuses = ACCOUNT_STATUSES;
  protected readonly appetites = APPETITES;
  protected readonly groupFields = ACCOUNT_GROUPS;
  protected readonly groupLabels = GROUP_LABELS;
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly statusTone = STATUS_TONE;
  protected readonly placeholders = [1, 2, 3, 4, 5];

  /**
   * The search box text. Follows the URL (a reload or the header search), but keeps what
   * is being typed when the URL only differs by surrounding spaces.
   */
  protected readonly searchText = linkedSignal<string, string>({
    source: () => this.view().search,
    computation: (search, previous) =>
      previous && previous.value.trim() === search ? previous.value : search,
  });

  protected readonly filterCount = computed(
    () => Number(this.view().status !== null) + Number(this.view().appetite !== null),
  );
  protected readonly filtered = computed(() => hasFilters(this.view()));
  /** What the empty state's button resets: the search, the filters, or both. */
  protected readonly clearLabel = computed(() => {
    const search = this.view().search !== '';
    if (!this.filterCount()) return 'Clear search';
    return search ? 'Clear search and filters' : 'Clear filters';
  });
  protected readonly sortLabel = computed(() => {
    const view = this.view();
    const column = COLUMNS.find((item) => item.field === view.sort);
    return column ? `${column.label}, ${view.order === 'asc' ? 'ascending' : 'descending'}` : '';
  });
  protected readonly caption = computed(() =>
    this.sortLabel() ? `${this.heading()}, sorted by ${this.sortLabel()}` : this.heading(),
  );
  protected readonly loading = computed(() => this.state().status === 'loading');

  protected lossTone(lossRatio: number): Tone {
    return LOSS_RATIO_TONE[lossRatioBand(lossRatio)];
  }

  protected ariaSort(field: AccountSortField): 'ascending' | 'descending' | null {
    const view = this.view();
    if (view.sort !== field) return null;
    return view.order === 'asc' ? 'ascending' : 'descending';
  }

  protected onSearch(text: string): void {
    this.searchText.set(text);
    this.store.search(text);
  }

  /** Header click: ascending, then descending, then back to the API order. */
  protected toggleSort(field: AccountSortField): void {
    const view = this.view();
    if (view.sort !== field) {
      this.store.updateView({ sort: field, order: 'asc' });
    } else if (view.order === 'asc') {
      this.store.updateView({ order: 'desc' });
    } else {
      this.store.updateView({ sort: null, order: 'asc' });
    }
  }

  protected setGroup(group: AccountGroup | null): void {
    this.store.updateView({ group });
  }
}
