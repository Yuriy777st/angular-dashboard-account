import { Component, computed, input, output } from '@angular/core';
import { PortfolioGoals as Goals, ProgressGoal } from '../../../core/models/market.model';
import { dataOf, LoadState } from '../../../core/state/load-state';
import { formatCompactCurrency } from '../../../shared/pipes/format';
import { Card } from '../../../shared/ui/card/card';
import { MeterBar } from '../../../shared/ui/meter-bar/meter-bar';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import { GaugeTone, GaugeZone, TargetGauge } from '../../../shared/ui/target-gauge/target-gauge';

interface GaugeView {
  min: number;
  max: number;
  zones: GaugeZone[];
  caption: string;
  captionTone: GaugeTone;
  valueText: string;
}

interface MoneyGoalView {
  key: string;
  title: string;
  goal: ProgressGoal;
  percent: number;
  current: string;
  target: string;
}

const percent = (value: number): string => `${value}%`;

/** Portfolio goals: loss ratio and retention against their targets, two money goals. */
@Component({
  selector: 'app-portfolio-goals',
  imports: [Card, TargetGauge, MeterBar, Skeleton, StateMessage],
  templateUrl: './portfolio-goals.html',
  styleUrl: './portfolio-goals.scss',
})
export class PortfolioGoals {
  readonly state = input.required<LoadState<Goals>>();
  readonly retry = output();

  protected readonly goals = computed(() => dataOf(this.state()));
  protected readonly percent = percent;

  /**
   * Lower is better. Scale and zones follow the mockup: good well under the target, watch
   * around it, poor above it (at 55%: scale 34–73, good to 49, watch to 58).
   */
  protected readonly lossRatio = computed<GaugeView | null>(() => {
    const goal = this.goals()?.lossRatio;
    if (!goal) return null;
    const good = goal.current <= goal.target;
    const change = `${goal.change > 0 ? '+' : ''}${goal.change}%`;
    return {
      min: goal.target - 21,
      max: goal.target + 18,
      zones: [
        { to: goal.target - 6, tone: 'success' },
        { to: goal.target + 3, tone: 'warning' },
        { to: goal.target + 18, tone: 'danger' },
      ],
      caption: `${change} (${good ? 'GOOD' : 'ABOVE TARGET'})`,
      captionTone: good ? 'success' : 'danger',
      valueText:
        `${goal.current}%, target ${goal.target}% or lower, ` +
        `${good ? 'on target' : 'above target'}, ${change} against last period`,
    };
  });

  /**
   * A target range: far below it is poor, then watch, the range is good, above it is watch.
   * Scale as in the mockup (at 85–90%: scale 67–102, poor to 73).
   */
  protected readonly retention = computed<GaugeView | null>(() => {
    const goal = this.goals()?.renewalRetention;
    if (!goal) return null;
    const status =
      goal.current < goal.targetMin
        ? 'BELOW TARGET'
        : goal.current > goal.targetMax
          ? 'ABOVE TARGET'
          : 'ON TARGET';
    return {
      min: goal.targetMin - 18,
      max: goal.targetMax + 12,
      zones: [
        { to: goal.targetMin - 12, tone: 'danger' },
        { to: goal.targetMin, tone: 'warning' },
        { to: goal.targetMax, tone: 'success' },
        { to: goal.targetMax + 12, tone: 'warning' },
      ],
      caption: status,
      captionTone: status === 'ON TARGET' ? 'success' : 'warning',
      valueText: `${goal.current}%, target ${goal.targetMin} to ${goal.targetMax}%, ${status.toLowerCase()}`,
    };
  });

  protected readonly moneyGoals = computed<MoneyGoalView[]>(() => {
    const goals = this.goals();
    if (!goals) return [];
    const view = (key: string, title: string, goal: ProgressGoal): MoneyGoalView => ({
      key,
      title,
      goal,
      percent: goal.target > 0 ? Math.round((goal.current / goal.target) * 100) : 0,
      current: formatCompactCurrency(goal.current),
      target: formatCompactCurrency(goal.target),
    });
    return [
      view('new-business', 'New business target', goals.newBusiness),
      view('annual-gwp', 'Annual GWP target', goals.annualGwp),
    ];
  });
}
