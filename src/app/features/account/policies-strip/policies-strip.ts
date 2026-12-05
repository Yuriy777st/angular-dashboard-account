import { DatePipe, CurrencyPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { Policy } from '../../../core/models/policy.model';
import { dataOf, LoadState } from '../../../core/state/load-state';
import { LineIcon } from '../../../shared/ui/line-icon/line-icon';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StateMessage } from '../../../shared/ui/state-message/state-message';

/** One card per policy of the account: line, renewal premium, effective date. */
@Component({
  selector: 'app-policies-strip',
  imports: [DatePipe, CurrencyPipe, LineIcon, Skeleton, StateMessage],
  templateUrl: './policies-strip.html',
  styleUrl: './policies-strip.scss',
})
export class PoliciesStrip {
  readonly state = input.required<LoadState<Policy[]>>();
  readonly retry = output();

  protected readonly policies = computed(() => dataOf(this.state()) ?? []);
  protected readonly placeholders = [1, 2, 3, 4];
}
