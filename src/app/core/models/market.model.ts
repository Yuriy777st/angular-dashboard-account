export type NewsSeverity = 'high' | 'medium' | 'info';

export interface NewsItem {
  id: number;
  title: string;
  severity: NewsSeverity;
  source: string;
  /** ISO date-time. */
  publishedAt: string;
}

/** A goal measured against a single target value. */
export interface ProgressGoal {
  current: number;
  target: number;
}

/** Loss ratio goal, %. */
export interface LossRatioGoal extends ProgressGoal {
  /** Change against the previous period, in percentage points. */
  change: number;
}

/** A goal measured against a target range, e.g. renewal retention 85–90 %. */
export interface RangeGoal {
  current: number;
  targetMin: number;
  targetMax: number;
}

export interface PortfolioGoals {
  lossRatio: LossRatioGoal;
  /** Renewal retention, %. */
  renewalRetention: RangeGoal;
  newBusiness: ProgressGoal;
  annualGwp: ProgressGoal;
}
