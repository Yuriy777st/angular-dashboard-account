import {
  CdkMenu,
  CdkMenuGroup,
  CdkMenuItem,
  CdkMenuItemRadio,
  CdkMenuTrigger,
} from '@angular/cdk/menu';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { policyTotals, rateChange } from '../../../core/domain/account-metrics';
import { lossRatioBand } from '../../../core/domain/loss-ratio';
import { Policy, POLICY_STATUSES, PolicyStatus } from '../../../core/models/policy.model';
import { Toaster } from '../../../core/notifications/toaster';
import { dataOf } from '../../../core/state/load-state';
import { RowArrowNav } from '../../../shared/directives/row-arrow-nav';
import { Truncate } from '../../../shared/directives/truncate';
import { Badge } from '../../../shared/ui/badge/badge';
import { Icon } from '../../../shared/ui/icon/icon';
import { LineIcon } from '../../../shared/ui/line-icon/line-icon';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import { StatusDot } from '../../../shared/ui/status-dot/status-dot';
import { LOSS_RATIO_TONE, Tone } from '../../../shared/ui/tone';
import { AccountStore } from '../account-store';

export const POLICY_STATUS_TONE: Record<PolicyStatus, Tone> = {
  Active: 'success',
  Pending: 'warning',
  Expired: 'neutral',
  Cancelled: 'danger',
};
/** Rate changes above this, %, are flagged. */
export const RATE_CHANGE_ALERT = 5;

export type PolicyGrouping = 'status' | 'line' | null;

interface PolicyGroup {
  key: string;
  title: string | null;
  policies: Policy[];
}

/**
 * Policies of the account with a totals row. Search, the status filter and grouping are
 * local view state; totals follow what is shown. Adding and editing open dialog routes.
 */
@Component({
  selector: 'app-policies-table',
  imports: [
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItem,
    CdkMenuItemRadio,
    CdkMenuTrigger,
    CurrencyPipe,
    DatePipe,
    RowArrowNav,
    Truncate,
    Badge,
    Icon,
    LineIcon,
    Skeleton,
    StateMessage,
    StatusDot,
  ],
  templateUrl: './policies-table.html',
  styleUrl: './policies-table.scss',
})
export class PoliciesTable {
  protected readonly store = inject(AccountStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toaster = inject(Toaster);

  protected readonly statuses = POLICY_STATUSES;
  protected readonly statusTone = POLICY_STATUS_TONE;

  protected readonly search = signal('');
  protected readonly status = signal<PolicyStatus | null>(null);
  protected readonly grouping = signal<PolicyGrouping>(null);

  protected readonly all = computed(() => dataOf(this.store.policies()) ?? []);

  protected readonly visible = computed(() => {
    const query = this.search().trim().toLowerCase();
    const status = this.status();
    return this.all().filter(
      (policy) =>
        (status === null || policy.status === status) &&
        (!query || policy.line.toLowerCase().includes(query) || policy.policyNo.includes(query)),
    );
  });

  protected readonly groups = computed<PolicyGroup[]>(() => {
    const grouping = this.grouping();
    const policies = this.visible();
    if (!grouping) return [{ key: 'all', title: null, policies }];
    const byKey = new Map<string, Policy[]>();
    for (const policy of policies) {
      const key = policy[grouping];
      byKey.set(key, [...(byKey.get(key) ?? []), policy]);
    }
    return [...byKey].map(([key, items]) => ({ key, title: key, policies: items }));
  });

  /** The TOTAL row follows the rows on screen. */
  protected readonly totals = computed(() => policyTotals(this.visible()));

  protected readonly rateChange = rateChange;
  protected readonly rateAlert = RATE_CHANGE_ALERT;

  protected lossTone(lossRatio: number): Tone {
    return LOSS_RATIO_TONE[lossRatioBand(lossRatio)];
  }

  protected create(): void {
    if (!this.store.canEdit()) return;
    void this.router.navigate(['policies', 'new'], { relativeTo: this.route });
  }

  protected edit(policy: Policy): void {
    void this.router.navigate(['policies', policy.id, 'edit'], { relativeTo: this.route });
  }

  protected details(policy: Policy): void {
    this.toaster.info(`Details of policy ${policy.policyNo} are not available in this demo.`);
  }

  protected clear(): void {
    this.search.set('');
    this.status.set(null);
  }
}
