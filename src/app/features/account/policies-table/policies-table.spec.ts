import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Policy } from '../../../core/models/policy.model';
import { LoadState } from '../../../core/state/load-state';
import { AccountStore } from '../account-store';
import { ACCOUNT, POLICIES } from '../testing/account-fixtures';
import { PoliciesTable } from './policies-table';

describe('PoliciesTable', () => {
  const totalLossRatio = async (policies: Policy[]): Promise<string | undefined> => {
    const store: Partial<AccountStore> = {
      account: signal(ACCOUNT),
      canEdit: signal(true),
      policies: signal<LoadState<Policy[]>>({ status: 'ready', data: policies }),
      reloadPolicies: () => undefined,
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AccountStore, useValue: store }],
    });
    const fixture = TestBed.createComponent(PoliciesTable);
    await fixture.whenStable();
    const cells = (fixture.nativeElement as HTMLElement).querySelectorAll('tfoot td');
    return cells[cells.length - 2]?.textContent?.trim();
  };

  it('shows a weighted loss ratio of 0% in the totals row', async () => {
    const clean = POLICIES.map((policy) => ({ ...policy, lossRatio: 0 }));
    expect(await totalLossRatio(clean)).toBe('0%');
  });

  it('shows N/A in the totals row when no policy has loss history', async () => {
    const noHistory = POLICIES.map((policy) => ({ ...policy, lossRatio: null }));
    expect(await totalLossRatio(noHistory)).toBe('N/A');
  });
});
