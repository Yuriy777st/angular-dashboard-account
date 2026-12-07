import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatDateRangeInputHarness } from '@angular/material/datepicker/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { nextRequest } from '../../../testing/next-request';
import { Session } from '../../core/auth/session';
import { Policy } from '../../core/models/policy.model';
import { Toaster } from '../../core/notifications/toaster';
import { UNIQUE_CHECK_DEBOUNCE_MS } from './policy-form/policy-validators';
import { ACCOUNT_ROUTES } from './account.routes';
import {
  ACCOUNT,
  MESSAGES,
  POLICIES,
  SEGMENT_ACCOUNTS,
  WINNABILITY,
} from './testing/account-fixtures';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('AccountPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'accounts', children: ACCOUNT_ROUTES }],
          withComponentInputBinding(),
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove()));

  /** Opens the account page and answers its requests with the fixtures. */
  async function open() {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/accounts/103');
    (await nextRequest(http, '/api/accounts/103')).flush(ACCOUNT);
    await navigation;
    http.expectOne('/api/accounts/103/policies').flush(structuredClone(POLICIES));
    http.expectOne('/api/winnability/103').flush(structuredClone(WINNABILITY));
    http.expectOne((r) => r.url === '/api/accounts/103/messages').flush(structuredClone(MESSAGES));
    http
      .expectOne((r) => r.url === '/api/accounts' && r.params.get('segment') === ACCOUNT.segment)
      .flush(SEGMENT_ACCOUNTS);
    const stable = async () => {
      await wait(0);
      await harness.fixture.whenStable();
    };
    await stable();
    const root = () => harness.routeNativeElement as HTMLElement;
    const text = (selector: string) => root().querySelector(selector)?.textContent ?? '';
    const policyRows = () => root().querySelectorAll('app-policies-table tbody tr').length;
    const toasts = () =>
      TestBed.inject(Toaster)
        .toasts()
        .map((toast) => toast.message);
    return { harness, root, text, stable, policyRows, toasts };
  }

  /**
   * The policy form through Angular Material's component harnesses. The loader starts at
   * the document root, because the dialog, the select panel and the calendar open in the
   * CDK overlay, outside the page.
   */
  function policyForm(loader: HarnessLoader) {
    const input = (id: string) => loader.getHarness(MatInputHarness.with({ selector: `#${id}` }));
    return {
      async type(id: string, value: string) {
        const field = await input(id);
        await field.setValue(value);
        await field.blur();
      },
      async choose(id: string, option: string) {
        const select = await loader.getHarness(MatSelectHarness.with({ selector: `#${id}` }));
        await select.open();
        await select.clickOptions({ text: new RegExp(option) });
      },
      async term(start: string, end: string) {
        const range = await loader.getHarness(MatDateRangeInputHarness);
        await (await range.getStartInput()).setValue(start);
        const endInput = await range.getEndInput();
        await endInput.setValue(end);
        await endInput.blur();
      },
      async errors(label: RegExp) {
        const field = await loader.getHarness(
          MatFormFieldHarness.with({ floatingLabelText: label }),
        );
        return field.getTextErrors();
      },
    };
  }

  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
  const button = (scope: ParentNode, name: string) =>
    Array.from(scope.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes(name),
    ) as HTMLButtonElement;

  it('shows the resolved account with figures aggregated on the client', async () => {
    const { text } = await open();

    expect(text('h1')).toBe('Maritime Logistics Corp');
    // Exposure split by line of the policies, umbrella excluded.
    expect(text('app-performance-metrics app-bar-list')).toContain('71.4%');
    // Premium growth: all renewal premium against all expiring premium.
    expect(text('app-performance-metrics')).toContain('12.7%');
    // Market average of the segment's accounts (82 and 54).
    expect(text('app-winnability-panel app-bar-list')).toMatch(/Market Avg:?\s*68%/);
    expect(text('app-policies-table tfoot')).toContain('TOTAL (4)');
    expect(text('app-policies-table tfoot')).toContain('$1,150,000');
  });

  it('loads the next account when the route moves to it, cancelling stale requests', async () => {
    const { harness, text } = await open();

    const navigation = harness.navigateByUrl('/accounts/111');
    (await nextRequest(http, '/api/accounts/111')).flush({
      ...ACCOUNT,
      id: 111,
      name: 'Ironclad Freight Lines',
    });
    await navigation;
    const policies = http.expectOne('/api/accounts/111/policies');
    http.expectOne('/api/winnability/111');
    http.expectOne((r) => r.url === '/api/accounts/111/messages');
    // The segment is the same, so the market average is not requested again.
    http.expectNone((r) => r.url === '/api/accounts');

    // Moving on again before the answers arrive cancels them.
    const next = harness.navigateByUrl('/accounts/103');
    (await nextRequest(http, '/api/accounts/103')).flush(ACCOUNT);
    await next;
    expect(policies.cancelled).toBe(true);
    http.expectOne('/api/accounts/103/policies').flush(structuredClone(POLICIES));
    await harness.fixture.whenStable();

    expect(text('h1')).toBe('Maritime Logistics Corp');
    expect(text('app-policies-table tfoot')).toContain('TOTAL (4)');
  });

  it('filters the policies, and the totals follow the rows shown', async () => {
    const { root, text, stable, policyRows } = await open();

    const search = root().querySelector<HTMLInputElement>('#policies-search') as HTMLInputElement;
    search.value = 'umbrella';
    search.dispatchEvent(new Event('input'));
    await stable();

    expect(policyRows()).toBe(1);
    expect(text('app-policies-table tfoot')).toContain('TOTAL (1)');
    expect(text('app-policies-table tfoot')).toContain('$275,000');
  });

  it('adds a policy optimistically, rolls back a refused save, then saves', async () => {
    const { harness, stable, policyRows, toasts } = await open();
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/accounts/103/policies/new');
    await stable();
    expect(dialog()?.textContent).toContain('New policy');
    expect(document.activeElement?.id).toBe('policy-no');

    const form = policyForm(TestbedHarnessEnvironment.documentRootLoader(harness.fixture));
    await form.type('policy-no', '12345678');
    await form.choose('policy-line', 'Property');
    await form.choose('policy-status', 'Pending');
    await form.type('policy-renewalToTech', '60000');
    await form.type('policy-renewalTech', '62000');
    await form.type('policy-renewalPremium', '64830');
    await wait(UNIQUE_CHECK_DEBOUNCE_MS + 50);
    http.expectOne((r) => r.url === '/api/policies/check-unique').flush({ unique: true });
    await stable();

    button(dialog() as HTMLElement, 'Add policy').click();
    await stable();
    // Optimistic: the row is in the table while the server answers, and the form is locked.
    const create = http.expectOne({ method: 'POST', url: '/api/policies' });
    expect(create.request.body).toMatchObject({
      accountId: 103,
      policyNo: '12345678',
      line: 'Property',
      status: 'Pending',
      effective: null,
      expiration: null,
      renewalPremium: 64830,
    });
    expect(policyRows()).toBe(5);
    expect(button(dialog() as HTMLElement, 'Saving').disabled).toBe(true);

    create.flush({ message: 'Server error' }, { status: 500, statusText: 'Server Error' });
    await stable();
    expect(policyRows()).toBe(4);
    expect(dialog()?.querySelector('[role="alert"].server-error')?.textContent).toContain(
      'Something went wrong',
    );
    expect(toasts().at(-1)).toContain('Changes were reverted.');

    button(dialog() as HTMLElement, 'Add policy').click();
    await stable();
    const saved: Policy = { ...POLICIES[2], id: 5100, policyNo: '12345678', line: 'Property' };
    http.expectOne({ method: 'POST', url: '/api/policies' }).flush(saved);
    await stable();
    await harness.fixture.whenStable();

    expect(dialog()).toBeNull();
    expect(router.url).toBe('/accounts/103');
    expect(policyRows()).toBe(5);
    expect(toasts().at(-1)).toBe('Policy 12345678 added.');
  });

  it('shows field errors and focuses the first invalid field on submit', async () => {
    const { harness, stable } = await open();
    await TestBed.inject(Router).navigateByUrl('/accounts/103/policies/new');
    await stable();
    const form = policyForm(TestbedHarnessEnvironment.documentRootLoader(harness.fixture));

    await form.choose('policy-status', 'Active');
    await form.term('7/1/2026', '6/1/2026');
    button(dialog() as HTMLElement, 'Add policy').click();
    await stable();

    expect(document.activeElement?.id).toBe('policy-no');
    expect(await form.errors(/^Policy number/)).toEqual(['Policy number is required.']);
    expect(await form.errors(/^Line/)).toEqual(['Line is required.']);
    expect(await form.errors(/^Policy term/)).toEqual([
      'Expiration date must be after the effective date.',
    ]);
    http.expectNone({ method: 'POST', url: '/api/policies' });
  });

  it('opens a policy for editing from the row menu', async () => {
    const { root, stable } = await open();

    root().querySelector<HTMLButtonElement>('[aria-label="Actions for policy 4631092"]')?.click();
    await stable();
    button(document.body, 'Edit policy').click();
    await stable();

    expect(TestBed.inject(Router).url).toBe('/accounts/103/policies/5002/edit');
    expect(dialog()?.textContent).toContain('Edit policy');
    expect((document.getElementById('policy-no') as HTMLInputElement).value).toBe('4631092');
  });

  it('closes an unchanged policy dialog at once, and asks before discarding changes', async () => {
    const { harness, stable } = await open();
    const router = TestBed.inject(Router);
    const escape = async () => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await stable();
    };

    await router.navigateByUrl('/accounts/103/policies/new');
    await stable();
    await escape();
    expect(router.url).toBe('/accounts/103');
    expect(dialog()).toBeNull();

    await router.navigateByUrl('/accounts/103/policies/new');
    await stable();
    await policyForm(TestbedHarnessEnvironment.documentRootLoader(harness.fixture)).choose(
      'policy-status',
      'Active',
    );
    // Cancel, not Escape: in jsdom the closed select panel never finishes its animation,
    // so it stays the top overlay and takes the Escape key.
    button(dialog() as HTMLElement, 'Cancel').click();
    await stable();
    expect(dialog()?.textContent).toContain('Discard your changes?');
    expect(document.activeElement?.textContent?.trim()).toBe('Keep editing');
    button(dialog() as HTMLElement, 'Keep editing').click();
    await stable();
    expect(dialog()?.textContent).not.toContain('Discard your changes?');

    // Leaving the route (a link, the Back button) asks too. Not `whenStable`: the
    // navigation waits for the answer.
    const leaving = router.navigateByUrl('/accounts/103');
    await wait(50);
    expect(dialog()?.textContent).toContain('Discard your changes?');
    button(dialog() as HTMLElement, 'Discard').click();
    expect(await leaving).toBe(true);
    await stable();
    expect(router.url).toBe('/accounts/103');
    expect(dialog()).toBeNull();
  });

  it('keeps a viewer out of the policy dialog', async () => {
    TestBed.inject(Session).setRole('viewer');
    const { root, stable, toasts } = await open();

    expect(button(root(), '+ New').getAttribute('aria-disabled')).toBe('true');
    await TestBed.inject(Router).navigateByUrl('/accounts/103/policies/new');
    await stable();

    expect(TestBed.inject(Router).url).toBe('/accounts/103');
    expect(dialog()).toBeNull();
    expect(toasts()).toContain('Insufficient permissions: your role cannot open this page.');
  });

  it('applies a recommendation optimistically and reverts it when saving fails', async () => {
    const { root, stable, toasts } = await open();
    const panel = () => root().querySelector('app-winnability-panel') as HTMLElement;

    button(panel(), 'Apply').click();
    await stable();
    expect(panel().textContent).toContain('Applied');

    http
      .expectOne({ method: 'PATCH', url: '/api/winnability/103/recommendations/1' })
      .flush(null, { status: 503, statusText: 'Unavailable' });
    await stable();

    expect(panel().textContent).not.toContain('Applied');
    expect(toasts().at(-1)).toContain('The recommendation was not applied.');
  });

  it('replies to a message', async () => {
    const { root, stable } = await open();
    const card = () => root().querySelector('app-communication li') as HTMLElement;

    button(card(), 'Reply').click();
    await stable();
    const field = card().querySelector('textarea') as HTMLTextAreaElement;
    field.value = 'Thanks, we will review it.';
    field.dispatchEvent(new Event('input'));
    button(card(), 'Send').click();
    await stable();

    const request = http.expectOne({ method: 'PATCH', url: '/api/messages/1' });
    expect(request.request.body.tag).toBe('Responded');
    request.flush({ ...MESSAGES[0], tag: 'Responded', replies: request.request.body.replies });
    await stable();

    expect(card().textContent).toContain('Thanks, we will review it.');
    expect(card().textContent).toContain('Responded');
    expect(card().querySelector('textarea')).toBeNull();
  });
});
