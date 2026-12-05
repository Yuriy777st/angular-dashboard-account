export type PolicyStatus = 'Active' | 'Pending' | 'Expired' | 'Cancelled';

export const POLICY_STATUSES: readonly PolicyStatus[] = [
  'Active',
  'Pending',
  'Expired',
  'Cancelled',
];

/** Lines of business a policy can be written for. */
export const POLICY_LINES: readonly string[] = [
  'Marine Cargo',
  'General Liability',
  'Workers Comp',
  'Property',
  'Umbrella',
  'Commercial Auto',
  'Cyber Liability',
  'D&O Liability',
  'Environmental Liability',
  'Medical Malpractice',
  'Product Liability',
  'Professional Liability',
];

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
