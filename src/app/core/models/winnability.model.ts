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

/** Winnability of the account compared with the market, %. The account's own score is `Account.winnabilityScore`. */
export interface MarketPosition {
  marketAvg: number;
  topCompetitor: number;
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
  position: MarketPosition;
  increasing: WinnabilityFactor[];
  decreasing: WinnabilityFactor[];
  recommendations: Recommendation[];
}
