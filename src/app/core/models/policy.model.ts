export type PolicyStatus = 'Active' | 'Pending' | 'Expired' | 'Cancelled';

export interface Policy {
  id: number;
  accountId: number;
  /** 7–8 digit policy number. */
  policyNo: string;
  line: string;
  status: PolicyStatus;
  /** ISO date (yyyy-MM-dd); null while the policy is pending. */
  effective: string | null;
  expiration: string | null;
  expiringTech: number;
  expiringPremium: number;
  renewalToTech: number;
  renewalTech: number;
  renewalPremium: number;
  /** Loss ratio, %; null when there is no loss history yet. */
  lossRatio: number | null;
}

export type PolicyDraft = Omit<Policy, 'id'>;
