import { Component, inject } from '@angular/core';
import { Session } from '../../../core/auth/session';
import { Toaster } from '../../../core/notifications/toaster';
import { AccountsTable } from '../../../shared/accounts-table/accounts-table/accounts-table';

/**
 * Accounts list (`/accounts`): the shared accounts table, with its search, filters, sort,
 * grouping and page kept in this page's URL, as on the Dashboard.
 */
@Component({
  selector: 'app-accounts-page',
  imports: [AccountsTable],
  template: `
    <h1 class="visually-hidden">Accounts</h1>
    <app-accounts-table heading="All accounts" [canEdit]="canEdit()" (create)="notAvailable()" />
  `,
  styles: `
    :host {
      display: block;
      padding-block: var(--space-4) var(--space-8);
    }
  `,
})
export class AccountsPage {
  protected readonly canEdit = inject(Session).canEdit;
  private readonly toaster = inject(Toaster);

  protected notAvailable(): void {
    this.toaster.info('Creating accounts is not available in this demo.');
  }
}
