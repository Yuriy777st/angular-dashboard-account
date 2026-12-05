import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../../../core/auth/session';
import { NEW_ACCOUNT_DIALOG, openModal } from '../../../core/routing/modal-outlet';
import { AccountsTable } from '../../../shared/accounts-table/accounts-table/accounts-table';

/**
 * Accounts list (`/accounts`): the shared accounts table, with its search, filters, sort,
 * grouping and page kept in this page's URL, as on the Dashboard. "+ New" opens the add
 * account dialog over the list, in the app's modal outlet.
 */
@Component({
  selector: 'app-accounts-page',
  imports: [AccountsTable],
  template: `
    <h1 class="visually-hidden">Accounts</h1>
    <app-accounts-table heading="All accounts" [canEdit]="canEdit()" (create)="create()" />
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
  private readonly router = inject(Router);

  protected create(): void {
    void openModal(this.router, NEW_ACCOUNT_DIALOG);
  }
}
