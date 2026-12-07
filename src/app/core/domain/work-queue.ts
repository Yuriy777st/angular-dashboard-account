import { WorkQueueItem } from '../models/work-queue.model';

/** A task the current user still has to do: assigned to them and not completed. */
export function isOpenTask(item: Pick<WorkQueueItem, 'queue' | 'status'>): boolean {
  return item.queue === 'assigned' && item.status !== 'Completed';
}
