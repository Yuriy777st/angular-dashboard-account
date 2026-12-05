import { Component, computed, input, output } from '@angular/core';
import { factorScale } from '../../../core/domain/account-metrics';
import { Recommendation, Winnability } from '../../../core/models/winnability.model';
import { dataOf, LoadState } from '../../../core/state/load-state';
import { BarList, BarListItem } from '../../../shared/charts/bar-list/bar-list';
import { Sparkline } from '../../../shared/charts/sparkline/sparkline';
import { DotsRating } from '../../../shared/ui/dots-rating/dots-rating';
import { Icon } from '../../../shared/ui/icon/icon';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StateMessage } from '../../../shared/ui/state-message/state-message';

/**
 * Winnability of the account: overall score, its history, the position against the market,
 * the factors that raise or lower it, and recommendations that can be applied.
 */
@Component({
  selector: 'app-winnability-panel',
  imports: [BarList, Sparkline, DotsRating, Icon, Skeleton, StateMessage],
  templateUrl: './winnability-panel.html',
  styleUrl: './winnability-panel.scss',
})
export class WinnabilityPanel {
  readonly state = input.required<LoadState<Winnability>>();
  /** The account's own score, 0–100. */
  readonly score = input.required<number>();
  /** Average score of the segment, computed on the client; `null` while unknown. */
  readonly marketAverage = input<number | null>(null);
  readonly canEdit = input(true);
  readonly apply = output<Recommendation>();
  readonly retry = output();

  protected readonly data = computed(() => dataOf(this.state()));

  protected readonly position = computed<BarListItem[]>(() => {
    const data = this.data();
    if (!data) return [];
    const average = this.marketAverage();
    const competitor = data.position.topCompetitor;
    return [
      { label: 'Your score', value: this.score(), emphasis: true },
      ...(average === null ? [] : [{ label: 'Market Avg', value: average }]),
      ...(competitor === null ? [] : [{ label: 'Top competitor', value: competitor }]),
    ];
  });

  /** Bar width of a factor, %, against the strongest factor of both lists. */
  protected readonly scale = computed(() => {
    const data = this.data();
    return data ? factorScale(data.increasing, data.decreasing) : () => 0;
  });
}
