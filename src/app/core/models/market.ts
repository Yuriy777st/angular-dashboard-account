export type NewsSeverity = 'high' | 'medium' | 'info';

export interface NewsItem {
  id: number;
  title: string;
  severity: NewsSeverity;
  source: string;
  /** ISO date-time. */
  publishedAt: string;
}

export interface ProgressGoal {
  current: number;
  target: number;
}

export interface PortfolioGoals {
  /** Loss ratio, %; `change` is the delta to the previous period in percentage points. */
  lossRatio: ProgressGoal & { change: number };
  /** Renewal retention, %, with the target range. */
  renewalRetention: { current: number; targetMin: number; targetMax: number };
  newBusiness: ProgressGoal;
  annualGwp: ProgressGoal;
}
