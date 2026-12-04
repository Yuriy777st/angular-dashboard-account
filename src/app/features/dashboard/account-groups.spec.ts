import { Account } from '../../core/models/account.model';
import { groupAccounts } from './account-groups';

const account = (id: number, status: Account['status'], premium: number) =>
  ({ id, status, premium }) as Account;

describe('groupAccounts', () => {
  const accounts = [
    account(1, 'Active', 2_300_000),
    account(2, 'Under review', 1_700_000),
    account(3, 'Active', 875_000),
  ];

  it('keeps one unnamed group when not grouping', () => {
    const [group, ...rest] = groupAccounts(accounts, null);

    expect(rest).toEqual([]);
    expect(group.accounts.map((a) => a.id)).toEqual([1, 2, 3]);
    expect(group.premium).toBe(4_875_000);
  });

  it('groups in order of first appearance, keeping the sort order and summing premium', () => {
    const groups = groupAccounts(accounts, 'status');

    expect(groups.map((g) => [g.title, g.accounts.map((a) => a.id), g.premium])).toEqual([
      ['Status: Active', [1, 3], 3_175_000],
      ['Status: Under review', [2], 1_700_000],
    ]);
  });
});
