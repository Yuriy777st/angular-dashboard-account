import { ParamMap, Params } from '@angular/router';
import {
  AccountQuery,
  AccountSortField,
  AccountStatus,
  Appetite,
} from '../../core/models/account.model';
import { SortOrder } from '../../core/models/page.model';

export type AccountGroup = 'status' | 'appetite' | 'line';

/**
 * What the My accounts table shows. It lives in the URL query params, so a reload or a
 * shared link restores it; `parseAccountsView` and `toAccountsParams` convert both ways.
 */
export interface AccountsView {
  search: string;
  status: AccountStatus | null;
  appetite: Appetite | null;
  sort: AccountSortField | null;
  order: SortOrder;
  group: AccountGroup | null;
  /** 1-based. */
  page: number;
  pageSize: number;
}

export const ACCOUNT_STATUSES: readonly AccountStatus[] = ['Active', 'Under review', 'Pending'];
export const APPETITES: readonly Appetite[] = ['High', 'Medium', 'Cautious'];
export const ACCOUNT_GROUPS: readonly AccountGroup[] = ['status', 'appetite', 'line'];
export const PAGE_SIZES: readonly number[] = [5, 10, 20];
export const SORT_FIELDS: readonly AccountSortField[] = [
  'name',
  'line',
  'broker',
  'renewalDate',
  'premium',
  'ratedPremium',
  'lossRatio',
  'appetite',
  'status',
  'triage',
  'winnabilityScore',
];

export const DEFAULT_VIEW: AccountsView = {
  search: '',
  status: null,
  appetite: null,
  sort: null,
  order: 'asc',
  group: null,
  page: 1,
  pageSize: 10,
};

const oneOf = <T extends string>(allowed: readonly T[], value: string | null): T | null =>
  allowed.find((item) => item === value) ?? null;

const positiveInt = (value: string | null): number | null => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

/** Reads the view from query params. Unknown or invalid values fall back to the defaults. */
export function parseAccountsView(params: ParamMap): AccountsView {
  const size = positiveInt(params.get('size'));
  return {
    search: params.get('search')?.trim() ?? '',
    status: oneOf(ACCOUNT_STATUSES, params.get('status')),
    appetite: oneOf(APPETITES, params.get('appetite')),
    sort: oneOf(SORT_FIELDS, params.get('sort')),
    order: params.get('order') === 'desc' ? 'desc' : 'asc',
    group: oneOf(ACCOUNT_GROUPS, params.get('group')),
    page: positiveInt(params.get('page')) ?? DEFAULT_VIEW.page,
    pageSize: size !== null && PAGE_SIZES.includes(size) ? size : DEFAULT_VIEW.pageSize,
  };
}

/**
 * Query params for a change of the view, to merge into the URL. Default values become
 * `null`, which removes the param, so the URL only holds what differs from the defaults.
 */
export function toAccountsParams(changes: Partial<AccountsView>): Params {
  const params: Params = {};
  const set = (key: string, value: string | number | null, fallback: string | number | null) =>
    (params[key] = value === fallback || value === '' ? null : value);

  if ('search' in changes) set('search', changes.search?.trim() ?? '', '');
  if ('status' in changes) set('status', changes.status ?? null, null);
  if ('appetite' in changes) set('appetite', changes.appetite ?? null, null);
  if ('sort' in changes) set('sort', changes.sort ?? null, null);
  if ('order' in changes) set('order', changes.order ?? 'asc', 'asc');
  if ('group' in changes) set('group', changes.group ?? null, null);
  if ('page' in changes) set('page', changes.page ?? 1, 1);
  if ('pageSize' in changes) set('size', changes.pageSize ?? 10, DEFAULT_VIEW.pageSize);
  return params;
}

/** The API query for a view. Grouping is done on the client, so it is not sent. */
export function toAccountQuery(view: AccountsView): AccountQuery {
  return {
    page: view.page,
    pageSize: view.pageSize,
    search: view.search || undefined,
    sort: view.sort ?? undefined,
    order: view.sort ? view.order : undefined,
    status: view.status ?? undefined,
    appetite: view.appetite ?? undefined,
  };
}

/** Whether any filter narrows the list (search, status or appetite). */
export const hasFilters = (view: AccountsView): boolean =>
  view.search !== '' || view.status !== null || view.appetite !== null;
