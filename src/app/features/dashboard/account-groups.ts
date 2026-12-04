import { Account } from '../../core/models/account.model';
import { AccountGroup } from './accounts-view';

export interface AccountRowGroup {
  /** Group value, e.g. "Active"; empty when the rows are not grouped. */
  key: string;
  /** E.g. "Status: Active"; empty when the rows are not grouped. */
  title: string;
  accounts: Account[];
  /** Sum of `premium` in the group. */
  premium: number;
}

export const GROUP_LABELS: Record<AccountGroup, string> = {
  status: 'Status',
  appetite: 'Appetite',
  line: 'Line',
};

/**
 * Groups the accounts of the current page on the client, keeping their order (the server
 * sort) inside each group; groups come in order of first appearance. Without a group
 * field there is one unnamed group.
 */
export function groupAccounts(
  accounts: readonly Account[],
  group: AccountGroup | null,
): AccountRowGroup[] {
  if (group === null) {
    return [{ key: '', title: '', accounts: [...accounts], premium: sumPremium(accounts) }];
  }
  const groups = new Map<string, Account[]>();
  for (const account of accounts) {
    const key = account[group];
    groups.set(key, [...(groups.get(key) ?? []), account]);
  }
  return [...groups].map(([key, items]) => ({
    key,
    title: `${GROUP_LABELS[group]}: ${key}`,
    accounts: items,
    premium: sumPremium(items),
  }));
}

const sumPremium = (accounts: readonly Account[]): number =>
  accounts.reduce((total, account) => total + account.premium, 0);
