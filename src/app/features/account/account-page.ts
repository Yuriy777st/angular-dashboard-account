import { Component, inject, input } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Account } from '../../core/models/account.model';
import { Toaster } from '../../core/notifications/toaster';
import { AccountDetails } from './account-details/account-details';
import { AccountHeader } from './account-header/account-header';
import { AccountStatus } from './account-status/account-status';
import { AccountStore } from './account-store';
import { Communication } from './communication/communication';
import { PerformanceMetrics } from './performance-metrics/performance-metrics';
import { PoliciesStrip } from './policies-strip/policies-strip';
import { PoliciesTable } from './policies-table/policies-table';

/**
 * Account detail screen. The account is resolved before the page opens and bound to the
 * `account` input; the page-scoped `AccountStore` loads the rest. The add / edit policy
 * dialogs are child routes rendered into the outlet at the end.
 */
@Component({
  selector: 'app-account-page',
  imports: [
    AccountHeader,
    PerformanceMetrics,
    PoliciesStrip,
    AccountStatus,
    AccountDetails,
    Communication,
    PoliciesTable,
    RouterOutlet,
  ],
  templateUrl: './account-page.html',
  styleUrl: './account-page.scss',
  providers: [AccountStore],
})
export class AccountPage {
  /** From the route resolver (component input binding). */
  readonly account = input.required<Account>();

  protected readonly store = inject(AccountStore);
  private readonly toaster = inject(Toaster);

  protected notAvailable(feature: string): void {
    this.toaster.info(`${feature} is not available in this demo.`);
  }
}
