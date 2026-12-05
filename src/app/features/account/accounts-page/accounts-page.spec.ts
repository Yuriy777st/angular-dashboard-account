import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Account } from '../../../core/models/account.model';
import { ACCOUNT_ROUTES } from '../account.routes';
import { ACCOUNT } from '../testing/account-fixtures';

describe('AccountsPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'accounts', children: ACCOUNT_ROUTES }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('lists the accounts at /accounts, keeping the view in its own URL', async () => {
    const harness = await RouterTestingHarness.create('/accounts?status=Active&page=2');
    const request = http.expectOne((r) => r.url === '/api/accounts');
    expect(request.request.params.get('status')).toBe('Active');
    expect(request.request.params.get('_page')).toBe('2');
    request.flush([ACCOUNT] as Account[], { headers: { 'X-Total-Count': '11' } });
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('h1')?.textContent).toBe('Accounts');
    expect(root.querySelector('app-accounts-table h2')?.textContent?.trim()).toBe('All accounts');
    const link = root.querySelector<HTMLAnchorElement>('app-accounts-table tbody a');
    expect(link?.getAttribute('href')).toBe('/accounts/103');

    root.querySelector<HTMLButtonElement>('app-paginator nav button')?.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toMatch(/^\/accounts\?/);
  });
});
