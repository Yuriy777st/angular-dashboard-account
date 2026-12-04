import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ACCOUNT_ROUTES } from './account.routes';

describe('AccountPage', () => {
  it('reads the account id from the route', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'accounts', children: ACCOUNT_ROUTES }],
          withComponentInputBinding(),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create('/accounts/103');

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.trim()).toBe(
      'Account 103',
    );
  });
});
