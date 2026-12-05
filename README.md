# AngularDashboardAccount

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

End-to-end tests use [Playwright](https://playwright.dev/) (specs in `e2e/`, Chromium at
1920 x 1080):

```bash
npx playwright install chromium   # once
npm run e2e
```

Playwright starts its own mock API on port 3100 and dev server on port 4300 (proxying `/api`
through `e2e/proxy.conf.json`), so the tests never write to the API you develop against on 3001. The happy path filters the Dashboard accounts, reloads, opens an account and adds a
policy.

## Next steps

### Edit an account

Accounts can be created (the `new-account` dialog in the modal outlet), but not edited yet.
The mockups have no edit control for an account, and the policy form already covers an edit
mode, so this was left out. The plan:

- **Route:** `/accounts/:id/edit`, a dialog over the account page, behind
  `roleGuard('underwriter')`; opened from an "Edit account" item in the accounts table row
  menu.
- **Form:** the same Signal Forms `AccountForm`, with the model starting from the account
  instead of an empty one. The name check passes the account's own id
  (`/accounts/check-unique?name=…&excludeId=…`), so its current name is not reported as
  taken.
- **State:** the account page reads the account from the route resolver, which does not
  change afterwards. `AccountStore` would hold it as a writable `linkedSignal` of the
  resolved data and set the server's copy after a save. The header, metrics and page title
  then update. A changed segment reloads the segment accounts for the market average.
- **Saving:** pessimistic, as when creating (a single record, no list to keep in step), with
  the server's 409 shown on the name field.
- **Server:** `PATCH /accounts/:id` with the same validation as `POST /accounts`, and
  `excludeId` in the name check.
- **Unsaved changes:** ask before closing the dialog while the form is dirty.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
