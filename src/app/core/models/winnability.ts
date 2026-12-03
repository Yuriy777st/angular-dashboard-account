export interface TrendPoint {
  label: string;
  value: number;
}

export interface WinnabilityFactor {
  id: number;
  label: string;
  /** Impact on winnability, percentage points (negative for decreasing factors). */
  impact: number;
}

export interface Recommendation {
  id: number;
  title: string;
  description: string;
  applied: boolean;
}

export interface Winnability {
  /** Same as `accountId`. */
  id: number;
  accountId: number;
  history: TrendPoint[];
  position: { marketAvg: number; topCompetitor: number };
  increasing: WinnabilityFactor[];
  decreasing: WinnabilityFactor[];
  recommendations: Recommendation[];
}
