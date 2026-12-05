import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../../core/auth/session';
import { NEW_ACCOUNT_DIALOG, openModal } from '../../core/routing/modal-outlet';
import { Toaster } from '../../core/notifications/toaster';
import { AccountsTable } from '../../shared/accounts-table/accounts-table/accounts-table';
import { DashboardStore } from './dashboard-store';
import { MarketIntelligence } from './market-intelligence/market-intelligence';
import { PortfolioGoals } from './portfolio-goals/portfolio-goals';
import { QuickActions } from './quick-actions/quick-actions';
import { WorkQueue } from './work-queue/work-queue';

/**
 * Dashboard screen. It provides `DashboardStore`, so the state lives as long as the page;
 * the widgets get their data as inputs. My accounts is the shared accounts table, which
 * keeps its own state in the URL.
 */
@Component({
  selector: 'app-dashboard-page',
  imports: [WorkQueue, PortfolioGoals, QuickActions, MarketIntelligence, AccountsTable],
  providers: [DashboardStore],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  protected readonly store = inject(DashboardStore);
  protected readonly canEdit = inject(Session).canEdit;
  private readonly toaster = inject(Toaster);
  private readonly router = inject(Router);

  /** Opens the add account dialog over the Dashboard, which stays as it is underneath. */
  protected createAccount(): void {
    void openModal(this.router, NEW_ACCOUNT_DIALOG);
  }

  protected notAvailable(feature: string): void {
    this.toaster.info(`${feature} is not available in this demo.`);
  }
}
