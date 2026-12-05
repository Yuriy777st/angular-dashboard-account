import { DatePipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WorkItemStatus, WorkQueueName } from '../../../core/models/work-queue.model';
import { dataOf, LoadState } from '../../../core/state/load-state';
import { RowArrowNav } from '../../../shared/directives/row-arrow-nav';
import { RowLink } from '../../../shared/directives/row-link';
import { Truncate } from '../../../shared/directives/truncate';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Card } from '../../../shared/ui/card/card';
import { PillTab, PillTabs } from '../../../shared/ui/pill-tabs/pill-tabs';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import { StatusDot } from '../../../shared/ui/status-dot/status-dot';
import { Tone } from '../../../shared/ui/tone';
import { AccountActions } from '../../../shared/accounts-table/account-actions/account-actions';
import { WorkQueueRow } from '../dashboard-store';

const QUEUES: readonly { value: WorkQueueName; label: string }[] = [
  { value: 'assigned', label: 'Assigned to me' },
  { value: 'pending-review', label: 'Pending Review' },
  { value: 'referrals', label: 'Referrals' },
];

const STATUS_TONE: Record<WorkItemStatus, Tone> = {
  New: 'info',
  'Pending Review': 'warning',
  Completed: 'success',
};

/** Work queue card: one tab per queue with its item count, and the items of the selected one. */
@Component({
  selector: 'app-work-queue',
  imports: [
    Card,
    PillTabs,
    Avatar,
    StatusDot,
    Skeleton,
    StateMessage,
    AccountActions,
    RouterLink,
    DatePipe,
    RowArrowNav,
    Truncate,
    RowLink,
  ],
  templateUrl: './work-queue.html',
  styleUrl: './work-queue.scss',
})
export class WorkQueue {
  readonly state = input.required<LoadState<WorkQueueRow[]>>();
  readonly retry = output();

  protected readonly selected = signal<string>('assigned');
  protected readonly statusTone = STATUS_TONE;
  protected readonly placeholders = [1, 2, 3, 4, 5];

  private readonly items = computed(() => dataOf(this.state()) ?? []);

  /** Tab counters are derived from the loaded items; unknown while loading. */
  protected readonly tabs = computed<PillTab[]>(() => {
    const loaded = this.state().status === 'ready';
    return QUEUES.map((queue) => ({
      ...queue,
      count: loaded ? this.items().filter((item) => item.queue === queue.value).length : undefined,
    }));
  });

  protected readonly rows = computed(() =>
    this.items().filter((item) => item.queue === this.selected()),
  );

  protected readonly selectedLabel = computed(
    () => QUEUES.find((queue) => queue.value === this.selected())?.label ?? '',
  );
}
