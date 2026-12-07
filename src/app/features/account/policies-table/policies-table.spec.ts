import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Account } from '../../../core/models/account.model';
import { Policy } from '../../../core/models/policy.model';
import { LoadState } from '../../../core/state/load-state';
import { AccountStore } from '../account-store';
import { PoliciesTable } from './policies-table';

const policy = (overrides: Partial<Policy>): Policy => ({
  id: 1,
  accountId: 1,
  policyNo: '1234567',
  line: 'Property',
  status: 'Active',
  effective: '2026-01-01',
  expiration: '2027-01-01',
  expiringTech: 1000,
  expiringPremium: 1000,
  renewalToTech: 1000,
  renewalTech: 1000,
  renewalPremium: 1000,
  lossRatio: null,
  ...overrides,
});

describe('PoliciesTable', () => {
  const totalLossRatio = async (policies: Policy[]): Promise<string | undefined> => {
    const store: Partial<AccountStore> = {
      account: signal({ id: 1, name: 'Acme' } as Account),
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
    expect(await totalLossRatio([policy({ lossRatio: 0 }), policy({ id: 2, lossRatio: 0 })])).toBe(
      '0%',
    );
  });

  it('shows N/A in the totals row when no policy has loss history', async () => {
    expect(await totalLossRatio([policy({ lossRatio: null })])).toBe('N/A');
  });
});
