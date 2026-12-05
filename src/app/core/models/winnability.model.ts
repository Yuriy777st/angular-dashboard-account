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

/**
 * Best competitor's winnability for the account, %. The account's own score is
 * `Account.winnabilityScore`; the market average is computed on the client from the
 * accounts of the same segment (see `marketAverage`).
 */
export interface MarketPosition {
  /** `null` while no competitor is known (a new account). */
  topCompetitor: number | null;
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
