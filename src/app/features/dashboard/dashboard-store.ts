import { inject, Injectable } from '@angular/core';
import { combineLatest, map } from 'rxjs';
import { MarketApi } from '../../core/api/market-api';
import { UsersApi } from '../../core/api/users-api';
import { WorkQueueApi } from '../../core/api/work-queue-api';
import { WorkQueueItem } from '../../core/models/work-queue.model';
import { reloadable } from '../../core/state/reloadable';

export interface WorkQueueRow extends WorkQueueItem {
  /** Originator's full name, or "Me" for the current user. */
  originator: string;
}

/**
 * State of the Dashboard widgets (work queue, goals, market news), provided by the page
 * component, so it lives as long as the page. The My accounts table has its own store.
 */
@Injectable()
export class DashboardStore {
  private readonly usersApi = inject(UsersApi);
  private readonly workQueueApi = inject(WorkQueueApi);
  private readonly marketApi = inject(MarketApi);

  // --- Work queue, goals, market news --------------------------------------------------

  private readonly workQueue = reloadable(() =>
    combineLatest([this.workQueueApi.items$, this.usersApi.users$, this.usersApi.me$]).pipe(
      map(([items, users, me]) => {
        const names = new Map(users.map((user) => [user.id, `${user.firstName} ${user.lastName}`]));
        return items.map((item): WorkQueueRow => ({
          ...item,
          originator:
            item.originatorId === me.id ? 'Me' : (names.get(item.originatorId) ?? 'Unknown'),
        }));
      }),
    ),
  );
  readonly workQueueState = this.workQueue.state;
  readonly reloadWorkQueue = this.workQueue.reload;

  private readonly goals = reloadable(() => this.marketApi.portfolioGoals$);
  readonly goalsState = this.goals.state;
  readonly reloadGoals = this.goals.reload;

  private readonly news = reloadable(() => this.marketApi.news$);
  readonly newsState = this.news.state;
  readonly reloadNews = this.news.reload;
}
