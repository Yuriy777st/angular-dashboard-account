export type WorkQueueName = 'assigned' | 'pending-review' | 'referrals';
export type WorkItemStatus = 'New' | 'Pending Review' | 'Completed';

export interface WorkQueueItem {
  id: number;
  queue: WorkQueueName;
  originatorId: number;
  accountId: number;
  accountName: string;
  line: string;
  type: string;
  status: WorkItemStatus;
  /** ISO date (yyyy-MM-dd). */
  createdAt: string;
}
