import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { nextRequest } from '../../../testing/next-request';
import { Account } from '../../core/models/account.model';
import { Toaster } from '../../core/notifications/toaster';
import { accountResolver } from './account-resolver';

@Component({ template: '{{ account().name }}' })
class AccountStub {
  readonly account = input.required<Account>();
}

@Component({ template: 'Dashboard' })
class DashboardStub {}

describe('accountResolver', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: 'dashboard', component: DashboardStub },
            {
              path: 'accounts/:id',
              resolve: { account: accountResolver },
              component: AccountStub,
            },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('loads the account before the page opens and passes it as an input', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/accounts/103');

    (await nextRequest(http, '/api/accounts/103')).flush({
      id: 103,
      name: 'Maritime Logistics Corp',
    } as Account);
    await navigation;

    expect(harness.routeNativeElement?.textContent).toBe('Maritime Logistics Corp');
  });

  it('goes back to the dashboard when the account cannot be loaded', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/accounts/999');

    (await nextRequest(http, '/api/accounts/999')).flush(null, {
      status: 404,
      statusText: 'Not Found',
    });
    await navigation;

    expect(TestBed.inject(Router).url).toBe('/dashboard');
  });

  it('rejects an invalid id without a request', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/accounts/abc');

    expect(TestBed.inject(Router).url).toBe('/dashboard');
    expect(
      TestBed.inject(Toaster)
        .toasts()
        .map((t) => t.message),
    ).toEqual(['This account does not exist.']);
    http.expectNone(() => true);
  });
});
