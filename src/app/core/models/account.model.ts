import { SortOrder } from './page.model';

export type Appetite = 'High' | 'Medium' | 'Cautious';
export type AccountStatus = 'Active' | 'Under review' | 'Pending';
export type AccountStage = 'Submitted' | 'Review' | 'Quote' | 'Bind' | 'Issue' | 'Renew';

export interface Address {
  street: string;
  city: string;
  state: string;
  zip: string;
}

export interface ComplianceItem {
  id: number;
  label: string;
  done: boolean;
}

export interface AttentionItem {
  id: number;
  title: string;
  note: string;
  actionLabel: string;
}

export interface AccountPerformance {
  /** Target loss ratio, %. */
  lossRatioTarget: number;
  /** Year-over-year premium growth, %. */
  premiumGrowthPct: number;
  premiumActual: number;
  premiumTarget: number;
}

export interface Account {
  id: number;
  name: string;
  segment: string;
  /** Primary line of business. */
  line: string;
  broker: string;
  underwriter: string;
  accountNumber: string;
  /** ISO date (yyyy-MM-dd). */
  renewalDate: string;
  premium: number;
  ratedPremium: number;
  /** Loss ratio, %. */
  lossRatio: number;
  appetite: Appetite;
  status: AccountStatus;
  triage: number;
  /** Winnability score, 0–100. */
  winnabilityScore: number;
  address: Address;
  stage: AccountStage;
  compliance: ComplianceItem[];
  needsAttention: AttentionItem[];
  performance: AccountPerformance;
}

/** The fields a user enters for a new account; the server fills the rest. */
export type AccountDraft = Pick<
  Account,
  'name' | 'segment' | 'line' | 'broker' | 'underwriter' | 'renewalDate' | 'appetite'
>;

/** Choices for a new account, collected by the server from the existing accounts. */
export interface AccountOptions {
  segments: string[];
  lines: string[];
  brokers: string[];
  underwriters: string[];
}

export const APPETITES: readonly Appetite[] = ['High', 'Medium', 'Cautious'];

export type AccountSortField =
  | 'name'
  | 'line'
  | 'broker'
  | 'renewalDate'
  | 'premium'
  | 'ratedPremium'
  | 'lossRatio'
  | 'appetite'
  | 'status'
  | 'triage'
  | 'winnabilityScore';

export interface AccountQuery {
  /** 1-based page number. */
  page: number;
  pageSize: number;
  search?: string;
  sort?: AccountSortField;
  order?: SortOrder;
  status?: AccountStatus;
  appetite?: Appetite;
  line?: string;
}
