# Underwriting Workbench (Angular test assignment)

An Angular SPA with two screens built from the provided mockups: the underwriter's
**Dashboard** and the **Account** detail page. Data comes from a mock REST API, so filters,
forms, caching, errors and roles behave like they would against a real backend.

**Live demo:** https://angular-dashboard-account.vercel.app

## Contents

- [Stack](#stack)
- [How to run](#how-to-run)
- [What is in the app](#what-is-in-the-app)
- [Architecture](#architecture)
- [State](#state)
- [Data fetching, caching and errors](#data-fetching-caching-and-errors)
- [Forms](#forms)
- [UI, charts and Material](#ui-charts-and-material)
- [Accessibility](#accessibility)
- [Testing and CI](#testing-and-ci)
- [Deviations from the mockups](#deviations-from-the-mockups)
- [AI and tools used](#ai-and-tools-used)
- [Done, not done, next steps](#done-not-done-next-steps)

## Stack

- **Angular 22.3**: standalone components, zoneless change detection, OnPush, signals,
  new control flow. Angular CLI 22 with the esbuild application builder, no SSR.
- **TypeScript 6** in strict mode, strict templates. **RxJS 7.8**. SCSS with design tokens
  as CSS custom properties.
- **Angular CDK** (Dialog, Menu) and **Angular Material** in the two dialog forms only.
  **@angular/aria** for the tab lists.
- **Mock API:** json-server 0.17, run locally by Node and in production by a Vercel Function.
- **Tests:** Vitest with jsdom (through `ng test`), Angular CDK component harnesses,
  Playwright with axe-core for e2e.
- **Quality:** angular-eslint (including template accessibility rules), Prettier, GitHub
  Actions CI, Vercel deploys with a preview for every pull request.

## How to run

```bash
npm ci
npm run start:api   # mock API on http://localhost:3001/api
npm start           # app on http://localhost:4200, proxies /api to the mock API
```

The app always calls the same-origin `/api`. Locally the dev server forwards it to the mock
API (`proxy.conf.json`); on Vercel the Function in `api/server.js` serves it.

| Task              | Command                                                     |
| ----------------- | ----------------------------------------------------------- |
| Unit tests        | `npm test` (watch), `npm run test:ci` (once)                |
| E2E tests         | `npx playwright install chromium` once, then `npm run e2e`  |
| Lint              | `npm run lint`                                              |
| Format            | `npm run format`, `npm run format:check`                    |
| Production build  | `npm run build` → `dist/angular-dashboard-account/browser`  |
| Visual comparison | `npm run visual -- --mockups <folder with the SVG mockups>` |

**Mock API options:** responses are delayed by 300 ms so the loading states are visible.
Change it with `MOCK_DELAY_MS=0 npm run start:api`, or per request with an `X-Mock-Delay`
header. Data is kept in memory: a restart brings back the seed in `mock-api/db.json`. On
Vercel this also means that saved changes do not survive a cold start of the Function.

**Roles:** the avatar menu (top right) switches the mock role between **Underwriter** (full
access) and **Viewer** (read only). The choice is kept in `localStorage`.

**E2E** starts its own mock API on port 3100 and dev server on port 4300 (proxying through
`e2e/proxy.conf.json`), so the tests never write to the API you develop against.

## What is in the app

**Dashboard** (`/dashboard`)

- Work Queue with tabs (Assigned to me, Pending review, Referrals), counters and row menus.
- Portfolio goals: loss ratio and renewal retention gauges, progress to the new business and
  GWP targets.
- Quick actions and Market intelligence.
- **My accounts**: search, filter by status and appetite, sort by any column, group by status,
  appetite or line, server-side pagination. All of it lives in the URL query params and comes
  back after a reload or the Back button. **+ New** opens the new account dialog.

**Account** (`/accounts/:id`)

- Header with breadcrumbs and Needs attention, Performance metrics (winnability, loss ratio,
  premium growth, exposure distribution), Policies strip, Account status stepper,
  Compliance.
- Account details with the Winnability section: score, historical trend, market position,
  factors and AI-powered recommendations (Apply is optimistic).
- Communication: filter, search and reply to messages.
- **Policies** table: search, filter, group, totals row, row menu. **+ New** and **Edit policy**
  open the policy dialog, which has its own URL.

**Also:** `/accounts`, a full accounts list that reuses the My accounts table, and
placeholder pages for Brokers, Submissions, Organizations, Goals & Rules and Admin.

## Architecture

```
src/app/
  core/       app-wide singletons: API services, interceptors, auth, routing helpers,
              domain calculations (core/domain), load state helpers (core/state), models
  shared/     presentational UI kit, SVG charts, pipes, directives, the accounts table
  layout/     header, main navigation, user menu
  features/
    dashboard/  lazy feature: page, store, widgets
    account/    lazy feature: account page, accounts list, store, forms and dialogs
```

- **Features do not import each other.** The accounts table is needed both on the Dashboard
  and on `/accounts`, so it lives in `shared/accounts-table` together with its store.
- **Every route is lazy** (`loadChildren` / `loadComponent`), and an unknown URL redirects to
  the Dashboard.
- **Resolver:** the account is loaded before its page opens. An invalid or missing id shows a
  toast and goes back to the Dashboard.
- **Guard:** `roleGuard('underwriter')` (`CanActivateFn`) protects the dialog routes only, not
  the account page: a viewer can read everything. A viewer who opens an edit URL lands on the
  page under it, with an "Insufficient permissions" toast.
- **Dialogs have URLs.** The policy dialog is a child route
  (`/accounts/:id/policies/new`, `/accounts/:id/policies/:policyId/edit`). The new account
  dialog is a named outlet, so it opens over whichever page started it:
  `/dashboard(modal:new-account)`. Both can be deep-linked, and the Back button closes them.
  Closing a changed form asks first (Escape, backdrop, Cancel, Back); reloading the tab shows
  the browser's warning.
- **Naming** follows the Angular v20+ style guide: no `.component` / `.service` suffixes,
  services named by intent (`AccountsApi`, `Session`, `Toaster`), models in `*.model.ts`.

## State

- **Signals for local and feature state, `computed()` for everything derived** (counters,
  totals, filtered rows, chart data). Components use `input()`, `output()` and `model()`.
- **One store per feature, scoped to its page:** `DashboardStore` and `AccountStore` are
  plain injectable classes in the `providers` of their page component, so their state lives
  and dies with the page. There is no global store.
- **The URL is the source of truth for list views.** The accounts table store reads the view
  from `queryParamMap` and changes it by navigating. Default values are not written, so a
  clean URL means the default view.
- **Optimistic updates** use `linkedSignal`: a writable copy of the loaded data that a save
  changes at once and a failed save puts back.

**Why not NgRx SignalStore.** It would fit a large codebase and team (one style for every
store, `withEntities`, DevTools, feature composition). Here it would add a dependency and
hide the RxJS that the assignment asks to show (`switchMap`, `shareReplay`,
`takeUntilDestroyed`). It is also built around its own state (`withState`, `patchState`),
while the accounts view already has one source of truth, the URL: a second copy would have
to be kept in step. The shared loading logic lives in small helpers instead (`core/state`).

## Data fetching, caching and errors

- **HttpClient and RxJS, bridged to signals with `toSignal()`.** `httpResource` is the newer
  option, but the assignment rates the RxJS approach, so it is used where it matters. The one
  exception is the Signal Forms async validator (`validateHttp`).
- **Cancellation:** `switchMap` drops stale requests: moving to another account, changing
  filters while a page loads, and typing in the async uniqueness checks.
- **Caching:** `shareReplay` keeps reference data and lists that do not change during a
  visit (news, work queue, current user, the new account choices). A failed request is not
  cached: the next subscriber tries again.
- **Cleanup:** subscriptions end with `takeUntilDestroyed()` or complete on their own.
- **States:** every list and widget has loading (skeletons), empty, filtered-empty and error
  (with Retry) states.
- **Interceptors:** `authInterceptor` adds a mock `Authorization: Bearer mock-<role>` header
  to API calls only. `errorInterceptor` turns failed requests into a toast with a readable
  message (the server's own text for a 409). Calls that show their own error and roll back
  (optimistic saves, uniqueness checks) opt out with the `skipErrorToast()` context.
- **Navigation feedback:** a thin progress bar at the top shows while a navigation takes
  longer than 150 ms, for example while the account resolver loads the account.
- **Mock API:** json-server, the same code locally and in the Vercel Function, with custom
  routes where the default ones are not enough:
  - `GET /accounts/check-unique` and `GET /policies/check-unique` for the async validators;
  - `POST /policies`, `PATCH` and `PUT /policies/:id` validate the policy number and return
    409 on a duplicate; the check and the write happen in one step, so two saves sent at the
    same time cannot both take the same number;
  - `PATCH /winnability/:accountId/recommendations/:id` changes one recommendation, so
    applying two recommendations at once cannot overwrite each other.

## Forms

Two forms on purpose, to show both approaches.

**Policy form: typed reactive forms** (as the assignment requires).

- `FormGroup` with `nonNullable` controls, sync validators (required, 7 or 8 digit policy
  number, money ranges), a cross-field term rule (dates required unless the policy is
  Pending; expiration after effective).
- Async uniqueness check of the policy number: debounced 400 ms, `switchMap` cancels the
  previous check, a failed check does not block saving.
- Errors under the fields after touch or submit; submit focuses the first invalid field.
- Saving shows `Saving…` and locks the form. The new or changed row appears in the table at
  once; if the server refuses, it is rolled back with a toast, and a 409 is shown on the
  policy number field.
- Dates go to the API as `yyyy-MM-dd` in local time (not `toISOString()`, which can move the
  date by a day).

**New account form: Signal Forms** (stable since Angular 22).

- A signal model and a `schema()` of rules that is tested on its own; `validateHttp` with its
  own debounce checks the name; `submit()` marks the fields touched, waits for the pending
  check and puts the server's 409 on the field.
- Material controls bind to it through `[formField]`.
- Saving is pessimistic (the list is paginated on the server, so there is no row to update
  optimistically); after it the app opens the new account.

## UI, charts and Material

- **Charts are small SVG components** without a chart library: sparkline, bar list, target
  gauge, meter bar. They take ready data through inputs; the numbers are computed from raw
  API data by pure functions in `core/domain` (exposure split, premium growth, weighted loss
  ratio, market average), all unit-tested.
- **Native `<table>`, not `mat-table`.** The tables need grouping with separate `tbody`
  elements and group header rows, a `tfoot` totals row, `colgroup` widths, and sorting and
  paging that live in the URL and on the server. Headers are sticky, rows highlight on hover
  and focus, the arrow keys move between rows, and a wide table scrolls inside a focusable
  region. `mat-table` would pay off with many or dynamic columns, client-side MatSort and
  MatPaginator, or virtual scrolling.
- **CDK** provides the Dialog (focus trap, focus restore) and the menus. **Material** is used
  only in the policy and account forms (`mat-form-field`, `mat-select`, date range picker),
  with a custom M3 theme built from the app's tokens. Its code ships only in the lazy dialog
  chunks.

## Accessibility

- axe reports no violations on the main screens and open dialogs, at 1920 and 768 px; the
  e2e suite checks this on every pull request (`e2e/a11y.spec.ts`).
- Keyboard: everything is reachable with Tab, tabs and table rows move with the arrow keys,
  menus and dialogs follow the WAI-ARIA patterns, focus returns to the control that opened a
  dialog.
- Labels and state: icon buttons have labels, sortable headers have `aria-sort`, loading
  regions use `aria-busy`, toasts are live regions. Disabled actions for a viewer stay
  focusable (`aria-disabled`) and explain why to screen readers and in a tooltip.
- The focus ring stays visible in forced colors (Windows High Contrast) mode, and motion is
  reduced when the system asks for it.
- **Colors changed from the mockups for WCAG AA contrast:** accent fill `#2563EB` instead of
  `#3B82F6`, small accent text `#60A5FA`, red text `#F87171`, lighter borders on form fields
  and search inputs, a dark backing behind the gauge values.

## Testing and CI

- **197 unit tests in 58 files** (Vitest). They test behaviour: stores and URL syncing,
  validators (including debounce and cancellation), domain calculations, interceptors, the
  resolver and the guard, directives, and integration tests of the Account page and the
  dialogs through `RouterTestingHarness`, `HttpTestingController` and Material component
  harnesses.
- **13 e2e tests** (Playwright):
  - the happy path (filter and sort the Dashboard accounts, reload, open an account, add a
    policy);
  - axe and layout checks on desktop and tablet;
  - a smoke test.
- **CI** (`.github/workflows/ci.yml`) runs on every pull request and push to `main`: lint,
  unit tests and build, then e2e. Vercel builds a preview for each pull request and deploys
  `main` to production.
- **Visual comparison:** `npm run visual` renders the SVG mockups, screenshots the app at
  the same width and compares them with pixelmatch, for the whole page and card by card. It
  helped align spacing and sizes (page mismatch: Dashboard 8.6%, Account 6.3%).

## Deviations from the mockups

- **Figures computed from the data** differ slightly where the mockup numbers cannot be
  derived from it:
  - premium growth is 12.7% (mockup: 12.4%);
  - the Policies totals row shows a like-for-like rate change and a premium-weighted loss
    ratio instead of the mockup's 6.9% and 58.3%.
- **How some figures are computed:**
  - exposure distribution uses renewal premium shares without Umbrella, which gives the
    mockup's 71.4 / 20 / 8.6;
  - the Loss ratio card shows the account's loss ratio (25%), as on the Dashboard.
- **Market average** in Winnability is the average score of accounts in the same segment.
- **Open tasks in the header** count the tasks assigned to the user that are not completed
  (9). The mockup shows 12, the same number as the Assigned to me tab, which also lists
  completed tasks.
- **Typos fixed:** "Prorerty" → Property, "Risks Models" → Risk Models.
- **Policy numbers** use the mockup format (7–8 digits), not the `PL-2025-0001` example from
  the brief.
- **Adding and editing policies** has no control in the mockups: **+ New** sits in the
  Policies table toolbar (as in My accounts), and **Edit policy** in the row menu.
- **Mobile:** the layout is responsive for desktop and tablet, as required; phones are out of
  scope.

## AI and tools used

- **Claude Code** was the main assistant, used as a pair programmer under my
  direction
- **Angular CLI MCP server** and the **`angular-developer` skill**: current Angular 22
  guidance (signals, Signal Forms, control flow, testing) and documentation lookups;
  scaffolding with `ng generate`.

## Done, not done, next steps

**Done:** both screens close to the mockups and responsive for desktop and tablet. All
items of the brief are covered:

- lazy routes, the resolver and the role guard;
- query param state;
- the interceptors;
- RxJS cancellation and caching;
- loading, empty and error states;
- the policy form with sync and async validation and an optimistic save with rollback;
- SVG charts;
- tables with sticky headers and row highlight;
- keyboard and screen reader support;
- unit and e2e tests, CI and a public deploy.

**Not done:**

- Brokers, Submissions, Organizations, Goals & Rules and Admin are placeholder pages.
- In Account details only the Winnability section is built; the other sections are listed but
  not filled.
- Quick actions and some row menu items show a "not available in this demo" toast.
- Authentication is a mock role switch, not real sign-in.
- There is no phone layout.
- Saved data is not persistent on Vercel (in-memory mock API).

**Next steps:**

- **Edit an account.** Accounts can be created but not edited yet. The plan:
  - route `/accounts/:id/edit`, a dialog over the account page behind
    `roleGuard('underwriter')`, opened from an "Edit account" item in the row menu;
  - the same Signal Forms `AccountForm`, starting from the account; the name check passes
    the account's own id (`excludeId`), so its current name is not reported as taken;
  - `AccountStore` would hold the account as a writable `linkedSignal` of the resolved data
    and set the server's copy after a save, so the header, metrics and page title update;
  - pessimistic save with the 409 on the name field; `PATCH /accounts/:id` on the server.
- **Persistent backend:** replace the in-memory mock with a database-backed API.
- **The other Account details sections** and the placeholder pages.
- **Phone layout.**
- **Wider e2e coverage:** viewer role, error paths, keyboard-only flows.
- **Virtual scrolling** for long lists if the data grows.
