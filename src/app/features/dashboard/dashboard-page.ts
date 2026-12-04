import { Component, inject } from '@angular/core';
import { Session } from '../../core/auth/session';
import { Toaster } from '../../core/notifications/toaster';
import { DashboardStore } from './dashboard-store';
import { MarketIntelligence } from './market-intelligence/market-intelligence';
import { MyAccounts } from './my-accounts/my-accounts';
import { PortfolioGoals } from './portfolio-goals/portfolio-goals';
import { QuickActions } from './quick-actions/quick-actions';
import { WorkQueue } from './work-queue/work-queue';

/**
 * Dashboard screen. It provides `DashboardStore`, so the state lives as long as the page;
 * the widgets get their data as inputs, except My accounts, which drives the store.
 */
@Component({
  selector: 'app-dashboard-page',
  imports: [WorkQueue, PortfolioGoals, QuickActions, MarketIntelligence, MyAccounts],
  providers: [DashboardStore],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  protected readonly store = inject(DashboardStore);
  protected readonly canEdit = inject(Session).canEdit;
  private readonly toaster = inject(Toaster);

  protected notAvailable(feature: string): void {
    this.toaster.info(`${feature} is not available in this demo.`);
  }
}
