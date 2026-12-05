import { Component, computed, input, output } from '@angular/core';
import { ExposureShare } from '../../../core/domain/account-metrics';
import { winnabilityLevel } from '../../../core/domain/winnability';
import { Account } from '../../../core/models/account.model';
import { BarList, BarListItem } from '../../../shared/charts/bar-list/bar-list';
import { CompactCurrencyPipe } from '../../../shared/pipes/compact-currency-pipe';
import { DotsRating } from '../../../shared/ui/dots-rating/dots-rating';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';

/**
 * Four headline figures: winnability, loss ratio against target, premium growth and the
 * exposure split by line. Growth and exposure are computed from the account's policies.
 */
@Component({
  selector: 'app-performance-metrics',
  imports: [DotsRating, BarList, CompactCurrencyPipe, Skeleton],
  templateUrl: './performance-metrics.html',
  styleUrl: './performance-metrics.scss',
})
export class PerformanceMetrics {
  readonly account = input.required<Account>();
  /** Year-over-year premium growth, %; `null` with no renewals to compare. */
  readonly premiumGrowth = input.required<number | null>();
  readonly exposure = input.required<readonly ExposureShare[]>();
  /** Policies are still loading, so the computed figures are not known yet. */
  readonly loading = input(false);
  readonly action = output<string>();

  protected readonly winnability = computed(() =>
    winnabilityLevel(this.account().winnabilityScore),
  );

  protected readonly exposureItems = computed<BarListItem[]>(() =>
    this.exposure().map((share) => ({ label: share.line, value: share.percent })),
  );
}
