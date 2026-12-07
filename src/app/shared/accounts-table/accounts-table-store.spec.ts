import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Account } from '../../core/models/account.model';
import { AccountsTableStore } from './accounts-table-store';

@Component({ template: '', providers: [AccountsTableStore] })
class Host {
  readonly store = inject(AccountsTableStore);
}

const accounts = (...ids: number[]) => ids.map((id) => ({ id, name: `Account ${id}` }) as Account);

describe('AccountsTableStore', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard', component: Host }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create();
    const host = await harness.navigateByUrl(url, Host);
    return { harness, store: host.store };
  }

  const accountRequests = () => http.match((r) => r.url === '/api/accounts');

  it('restores the view from the URL and requests that page', async () => {
    const { store } = await open('/dashboard?status=Active&sort=premium&order=desc&page=2');

    const [req] = accountRequests();
    expect(req.request.params.get('_page')).toBe('2');
    expect(req.request.params.get('status')).toBe('Active');
    expect(req.request.params.get('_sort')).toBe('premium');
    expect(req.request.params.get('_order')).toBe('desc');

    req.flush(accounts(111, 112), { headers: { 'X-Total-Count': '12' } });
    expect(store.accounts()).toEqual({
      status: 'ready',
      data: { items: accounts(111, 112), total: 12 },
    });
    expect(store.pageCount()).toBe(2);
  });

  it('writes changes to the URL, resets the page and cancels the stale request', async () => {
    const { harness, store } = await open('/dashboard?page=3');
    const [first] = accountRequests();

    store.updateView({ appetite: 'High' });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/dashboard?appetite=High');
    expect(first.cancelled).toBe(true);
    const [second] = accountRequests();
    expect(second.request.params.get('_page')).toBe('1');
    expect(second.request.params.get('appetite')).toBe('High');
  });

  it('keeps the last page on screen while the next one loads', async () => {
    const { harness, store } = await open('/dashboard');
    accountRequests()[0].flush(accounts(101), { headers: { 'X-Total-Count': '24' } });
    // Rendered, as the table does: the linked signal remembers what it last showed.
    expect(store.accountsPage()?.items).toEqual(accounts(101));

    store.updateView({ page: 2 });
    await harness.fixture.whenStable();

    expect(store.accounts().status).toBe('loading');
    expect(store.accountsPage()?.items).toEqual(accounts(101));
  });

  it('applies typed search once typing pauses', async () => {
    const { harness, store } = await open('/dashboard?page=2');

    store.search('Nam');
    store.search('  Namex ');
    expect(TestBed.inject(Router).url).toBe('/dashboard?page=2');

    await new Promise((resolve) => setTimeout(resolve, 350));
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/dashboard?search=Namex');
  });

  it('drops typed search when the search in the URL changes before typing pauses', async () => {
    const { harness, store } = await open('/dashboard?search=Namex');

    store.search('Namex Tech');
    store.clearFilters();
    await harness.fixture.whenStable();
    const cleared = TestBed.inject(Router).url;
    expect(cleared).not.toContain('search');

    await new Promise((resolve) => setTimeout(resolve, 350));
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(cleared);
  });

  it('shows an error state and loads again on retry', async () => {
    const { store } = await open('/dashboard');
    accountRequests()[0].flush(null, { status: 500, statusText: 'Server Error' });
    expect(store.accounts().status).toBe('error');

    store.reloadAccounts();
    accountRequests()[0].flush(accounts(101), { headers: { 'X-Total-Count': '1' } });
    expect(store.accounts().status).toBe('ready');
  });
});
