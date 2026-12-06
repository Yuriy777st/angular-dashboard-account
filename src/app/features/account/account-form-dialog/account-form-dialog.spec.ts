import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDatepickerInputHarness } from '@angular/material/datepicker/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { provideRouter, Router, RouterOutlet, withComponentInputBinding } from '@angular/router';
import { nextRequest } from '../../../../testing/next-request';
import { roleGuard } from '../../../core/auth/role-guard';
import { Session } from '../../../core/auth/session';
import { Account, AccountOptions } from '../../../core/models/account.model';
import { Toaster } from '../../../core/notifications/toaster';
import { MODAL_OUTLET, NEW_ACCOUNT_DIALOG } from '../../../core/routing/modal-outlet';
import { leaveDialogGuard } from '../../../core/routing/route-dialog';
import { UNIQUE_NAME_DEBOUNCE_MS } from '../account-form/account-form-schema';
import { ACCOUNT_ROUTES } from '../account.routes';
import { ACCOUNT } from '../testing/account-fixtures';
import { AccountFormDialog } from './account-form-dialog';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const OPTIONS: AccountOptions = {
  segments: ['Retail', 'Shipping/Logistics'],
  lines: ['Marine Cargo', 'Property'],
  brokers: ['Lockton', 'Marsh McLennan'],
  underwriters: ['Arthur Reed', 'Kate Johnson'],
};

/** The app shell's outlets: the page, and the modal outlet for dialogs over it. */
@Component({
  imports: [RouterOutlet],
  template: '<router-outlet /><router-outlet name="modal" />',
})
class Shell {}

describe('AccountFormDialog (modal outlet)', () => {
  let http: HttpTestingController;
  let router: Router;
  let fixture: ComponentFixture<Shell>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        // As in app.routes.ts.
        provideRouter(
          [
            { path: 'accounts', children: ACCOUNT_ROUTES },
            {
              path: NEW_ACCOUNT_DIALOG,
              outlet: MODAL_OUTLET,
              canActivate: [roleGuard('underwriter')],
              canDeactivate: [leaveDialogGuard],
              component: AccountFormDialog,
            },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(Shell);
  });

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove()));

  const stable = async () => {
    await wait(0);
    await fixture.whenStable();
  };
  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
  const button = (root: ParentNode | null, name: string) =>
    Array.from(root?.querySelectorAll('button') ?? []).find((b) =>
      b.textContent?.includes(name),
    ) as HTMLButtonElement;
  const toasts = () =>
    TestBed.inject(Toaster)
      .toasts()
      .map((toast) => toast.message);
  const listRequest = (r: { url: string }) => r.url === '/api/accounts';

  /** Shows the accounts list at `url`, answering its page request. */
  async function showList(url: string) {
    await router.navigateByUrl(url);
    await fixture.whenStable();
    http.expectOne(listRequest).flush([ACCOUNT] as Account[], {
      headers: { 'X-Total-Count': '1' },
    });
    await stable();
  }

  /** Answers the dialog's choices and the current user. */
  async function answerDialogData() {
    (await nextRequest(http, '/api/account-options')).flush(OPTIONS);
    http.expectOne('/api/me').flush({ id: 1, firstName: 'Arthur', lastName: 'Reed' });
    await stable();
  }

  it('opens over the page and closes without reloading it or losing its query', async () => {
    await showList('/accounts?status=Active');
    const list = fixture.nativeElement.querySelector('app-accounts-page');

    button(fixture.nativeElement, 'New').click();
    await stable();
    await answerDialogData();
    expect(router.url).toBe('/accounts(modal:new-account)?status=Active');
    expect(dialog()?.textContent).toContain('New account');
    // The list under the dialog is the same page: no new request for it.
    expect(fixture.nativeElement.querySelector('app-accounts-page')).toBe(list);
    http.expectNone(listRequest);

    button(dialog(), 'Cancel').click();
    await stable();
    expect(router.url).toBe('/accounts?status=Active');
    expect(dialog()).toBeNull();
    expect(fixture.nativeElement.querySelector('app-accounts-page')).toBe(list);
    http.expectNone(listRequest);
  });

  it('creates an account, showing a name the server refuses on the name field', async () => {
    await showList('/accounts(modal:new-account)');
    await answerDialogData();
    const loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    /**
     * Types a name and returns its debounced uniqueness check. Not through a harness:
     * harnesses wait for the app to be stable, and the check stays pending until flushed.
     */
    const typeName = async (value: string) => {
      const input = document.getElementById('account-name') as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      await wait(UNIQUE_NAME_DEBOUNCE_MS);
      return nextRequest(http, `/api/accounts/check-unique?name=${encodeURIComponent(value)}`);
    };
    const errors = async (label: RegExp) =>
      (
        await loader.getHarness(MatFormFieldHarness.with({ floatingLabelText: label }))
      ).getTextErrors();

    expect(document.activeElement?.id).toBe('account-name');
    const underwriter = await loader.getHarness(
      MatSelectHarness.with({ selector: '#account-underwriter' }),
    );
    expect(await underwriter.getValueText()).toBe('Arthur Reed');

    // Submitting the empty form marks every field and focuses the first invalid one.
    button(dialog(), 'Create account').click();
    await stable();
    expect(document.activeElement?.id).toBe('account-name');
    expect(await errors(/^Account name/)).toEqual(['Account name is required.']);
    expect(await errors(/^Segment/)).toEqual(['Segment is required.']);
    http.expectNone({ method: 'POST', url: '/api/accounts' });

    const renewal = await loader.getHarness(
      MatDatepickerInputHarness.with({ selector: '#account-renewal' }),
    );
    await renewal.setValue('3/15/2099');
    await renewal.blur();
    for (const [id, option] of [
      ['account-segment', 'Retail'],
      ['account-line', 'Property'],
      ['account-appetite', 'Medium'],
      ['account-broker', 'Lockton'],
    ]) {
      const select = await loader.getHarness(MatSelectHarness.with({ selector: `#${id}` }));
      await select.open();
      await select.clickOptions({ text: option });
    }
    (await typeName('Harbor Freight Co')).flush({ unique: true });
    await stable();

    // The name was taken after the check: the server's 409 lands on the name field.
    button(dialog(), 'Create account').click();
    await stable();
    const refused = http.expectOne({ method: 'POST', url: '/api/accounts' });
    expect(refused.request.body).toEqual({
      name: 'Harbor Freight Co',
      segment: 'Retail',
      line: 'Property',
      broker: 'Lockton',
      underwriter: 'Arthur Reed',
      renewalDate: '2099-03-15',
      appetite: 'Medium',
    });
    refused.flush({ message: 'Taken' }, { status: 409, statusText: 'Conflict' });
    await stable();
    expect(await errors(/^Account name/)).toEqual(['An account with this name already exists.']);
    expect(document.activeElement?.id).toBe('account-name');

    (await typeName('Harbor Freight Holdings')).flush({ unique: true });
    await stable();
    button(dialog(), 'Create account').click();
    await stable();
    http
      .expectOne({ method: 'POST', url: '/api/accounts' })
      .flush({ ...ACCOUNT, id: 126, name: 'Harbor Freight Holdings' });

    // The new account opens on its page, with the modal outlet closed: the resolver loads
    // it. (Not `whenStable`: the navigation waits for this request.)
    const created = await nextRequest(http, '/api/accounts/126');
    created.flush({ ...ACCOUNT, id: 126, name: 'Harbor Freight Holdings' });
    // The account page loads lazily; its own requests stay pending, so no `whenStable`.
    for (let i = 0; i < 100 && router.url !== '/accounts/126'; i++) await wait(10);
    expect(router.url).toBe('/accounts/126');
    expect(dialog()).toBeNull();
    expect(toasts().at(-1)).toBe('Account Harbor Freight Holdings created.');
  });

  it('asks before discarding a changed form, on Escape and when leaving', async () => {
    await showList('/accounts(modal:new-account)');
    await answerDialogData();
    const input = document.getElementById('account-name') as HTMLInputElement;
    input.value = 'Harbor';
    input.dispatchEvent(new Event('input'));
    await wait(UNIQUE_NAME_DEBOUNCE_MS);
    (await nextRequest(http, '/api/accounts/check-unique?name=Harbor')).flush({ unique: true });
    await stable();

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await stable();
    expect(dialog()?.textContent).toContain('Discard your changes?');
    button(dialog(), 'Keep editing').click();
    await stable();
    expect(router.url).toBe('/accounts(modal:new-account)');

    // Not `whenStable`: the navigation waits for the answer.
    const leaving = router.navigateByUrl('/accounts?status=Active');
    await wait(50);
    expect(dialog()?.textContent).toContain('Discard your changes?');
    button(dialog(), 'Discard').click();
    expect(await leaving).toBe(true);
    expect(dialog()).toBeNull();
    http.expectOne(listRequest).flush([]);
  });

  it('keeps a read-only role on the page, without the dialog', async () => {
    TestBed.inject(Session).setRole('viewer');
    await showList('/accounts(modal:new-account)?status=Active');

    expect(router.url).toBe('/accounts?status=Active');
    expect(dialog()).toBeNull();
    expect(toasts().at(-1)).toContain('Insufficient permissions');
  });
});
