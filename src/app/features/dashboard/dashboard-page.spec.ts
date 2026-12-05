import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Session } from '../../core/auth/session';
import { Account } from '../../core/models/account.model';
import { Toaster } from '../../core/notifications/toaster';
import { DASHBOARD_ROUTES } from './dashboard.routes';

@Component({ template: '' })
class Blank {}

const account = (id: number, name: string, status: Account['status']) =>
  ({
    id,
    name,
    status,
    segment: 'Large Enterprise',
    line: 'D&O Liability',
    broker: 'Willis Towers',
    renewalDate: '2025-04-16',
    premium: 2_300_000,
    ratedPremium: 2_800_000,
    lossRatio: 32,
    appetite: 'High',
    triage: 180,
    winnabilityScore: 88,
  }) as Account;

describe('DashboardPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'dashboard', children: DASHBOARD_ROUTES },
          { path: 'new-account', outlet: 'modal', component: Blank },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create(url);
    const root = () => harness.routeNativeElement as HTMLElement;
    const flushAccounts = (items: Account[], total = items.length) =>
      http
        .expectOne((r) => r.url === '/api/accounts')
        .flush(items, { headers: { 'X-Total-Count': String(total) } });
    return { harness, root, flushAccounts };
  }

  it('is lazy-loaded at /dashboard with its widgets', async () => {
    const { root } = await open('/dashboard');

    expect(root().querySelector('h1')?.textContent?.trim()).toBe('Dashboard');
    const headings = Array.from(root().querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(headings).toEqual([
      'Work Queue',
      'Portfolio goals',
      'Quick actions',
      'Market intelligence',
      'My accounts',
    ]);
  });

  it('lists accounts linked to their pages, and shows sorting in the URL and headers', async () => {
    const { harness, root, flushAccounts } = await open('/dashboard');
    flushAccounts([account(101, 'NAMEX Tech Solutions', 'Active')], 24);
    await harness.fixture.whenStable();

    const link = root().querySelector<HTMLAnchorElement>('app-accounts-table tbody a');
    expect(link?.textContent?.trim()).toBe('NAMEX Tech Solutions');
    expect(link?.getAttribute('href')).toBe('/accounts/101');
    expect(root().querySelector('app-paginator .range')?.textContent?.trim()).toBe('1–10 of 24');

    const premiumHeader = () =>
      Array.from(root().querySelectorAll<HTMLElement>('app-accounts-table th')).find((th) =>
        th.textContent?.includes('Premium'),
      ) as HTMLElement;
    premiumHeader().querySelector('button')?.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/dashboard?sort=premium');
    expect(premiumHeader().getAttribute('aria-sort')).toBe('ascending');
    const sortButton = Array.from(root().querySelectorAll<HTMLButtonElement>('.tool')).find((b) =>
      b.textContent?.includes('Sort'),
    );
    expect(sortButton?.classList).toContain('tool--active');
    expect(sortButton?.querySelector('.tool__arrow')?.textContent).toBe('↑');
  });

  it('groups the page by status with group totals', async () => {
    const { harness, root, flushAccounts } = await open('/dashboard?group=status');
    flushAccounts([
      account(101, 'NAMEX Tech Solutions', 'Active'),
      account(102, 'Alliance Healthcare Systems', 'Under review'),
      account(103, 'Maritime Logistics Corp', 'Active'),
    ]);
    await harness.fixture.whenStable();

    const groups = Array.from(root().querySelectorAll('.group-row th')).map((th) =>
      th.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(groups).toEqual([
      'Status: Active 2 accounts · $4.6M premium',
      'Status: Under review 1 account · $2.3M premium',
    ]);
  });

  it('offers to clear the filters when nothing matches', async () => {
    const { harness, root, flushAccounts } = await open('/dashboard?search=zzz&status=Pending');
    flushAccounts([]);
    await harness.fixture.whenStable();

    expect(root().querySelector('app-accounts-table [role="status"]')?.textContent).toContain(
      'Nothing matches the search and filters.',
    );
    Array.from(root().querySelectorAll<HTMLButtonElement>('.link-button'))
      .find((b) => b.textContent?.trim() === 'Clear search and filters')
      ?.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/dashboard');
  });

  it('shows chips for menu filters only; the search has its own input', async () => {
    const { harness, root, flushAccounts } = await open('/dashboard?search=tech');
    flushAccounts([account(101, 'NAMEX Tech Solutions', 'Active')]);
    await harness.fixture.whenStable();

    expect(root().querySelector('.chips')).toBeNull();
    expect(root().querySelector<HTMLInputElement>('#accounts-search')?.value).toBe('tech');
  });

  it('disables data-changing actions for a viewer', async () => {
    TestBed.inject(Session).setRole('viewer');
    const { harness, root } = await open('/dashboard');

    const newButton = Array.from(root().querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('+ New'),
    );
    newButton?.click();
    await harness.fixture.whenStable();

    expect(newButton?.getAttribute('aria-disabled')).toBe('true');
    expect(TestBed.inject(Toaster).toasts()).toEqual([]);
  });

  it('opens the add account dialog over the Dashboard, keeping its view and data', async () => {
    const { harness, root, flushAccounts } = await open('/dashboard?status=Active');
    flushAccounts([]);
    await harness.fixture.whenStable();
    const page = root().querySelector('app-dashboard-page');

    Array.from(root().querySelectorAll<HTMLButtonElement>('app-accounts-table button'))
      .find((b) => b.textContent?.includes('+ New'))
      ?.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/dashboard(modal:new-account)?status=Active');
    expect(root().querySelector('app-dashboard-page')).toBe(page);
    http.expectNone((r) => r.url === '/api/accounts');
  });
});
