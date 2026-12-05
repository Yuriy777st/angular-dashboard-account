import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterOutlet } from '@angular/router';
import { Session } from '../../../core/auth/session';
import { AccountsTable } from '../../../shared/accounts-table/accounts-table/accounts-table';

/**
 * Accounts list (`/accounts`): the shared accounts table, with its search, filters, sort,
 * grouping and page kept in this page's URL, as on the Dashboard. "+ New" opens the add
 * account dialog route (`/accounts/new`) over the list.
 */
@Component({
  selector: 'app-accounts-page',
  imports: [AccountsTable, RouterOutlet],
  template: `
    <h1 class="visually-hidden">Accounts</h1>
    <app-accounts-table heading="All accounts" [canEdit]="canEdit()" (create)="create()" />
    <router-outlet />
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
  private readonly route = inject(ActivatedRoute);

  protected create(): void {
    // Keeps the list's query (filters, page) under the dialog.
    void this.router.navigate(['new'], { relativeTo: this.route, queryParamsHandling: 'preserve' });
  }
}
