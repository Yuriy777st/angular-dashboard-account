import { Account, AccountOptions } from '../../../core/models/account.model';
import { Message } from '../../../core/models/message.model';
import { Policy } from '../../../core/models/policy.model';
import { Winnability } from '../../../core/models/winnability.model';

/** Test data for the Account feature: Maritime Logistics Corp, as in the mockup. */
export const ACCOUNT: Account = {
  id: 103,
  name: 'Maritime Logistics Corp',
  segment: 'Shipping/Logistics',
  line: 'Marine Cargo',
  broker: 'Marsh McLennan',
  underwriter: 'Kate Johnson',
  accountNumber: '54383',
  renewalDate: '2025-09-05',
  premium: 875_000,
  ratedPremium: 920_000,
  lossRatio: 25,
  appetite: 'High',
  status: 'Active',
  triage: 182,
  winnabilityScore: 82,
  address: {
    street: '425 Harbor Boulevard, Suite 300',
    city: 'Seattle',
    state: 'WA',
    zip: '98104',
  },
  stage: 'Renew',
  compliance: [
    { id: 1, label: 'KYC verification', done: true },
    { id: 2, label: 'Regulatory approval', done: false },
  ],
  needsAttention: [
    {
      id: 1,
      title: 'Marine Survey Required',
      note: 'Scheduled for 06/12/2025',
      actionLabel: 'Review details',
    },
  ],
  performance: {
    lossRatioTarget: 42,
    premiumGrowthPct: 12.4,
    premiumActual: 123_000_000,
    premiumTarget: 150_000_000,
  },
};

const policy = (
  id: number,
  policyNo: string,
  line: string,
  expiringPremium: number,
  renewalPremium: number,
  lossRatio: number | null,
  status: Policy['status'] = 'Active',
): Policy => ({
  id,
  accountId: 103,
  policyNo,
  line,
  status,
  effective: status === 'Pending' ? null : '2026-06-30',
  expiration: status === 'Pending' ? null : '2027-06-30',
  expiringTech: expiringPremium,
  expiringPremium,
  renewalToTech: renewalPremium,
  renewalTech: renewalPremium,
  renewalPremium,
  lossRatio,
});

export const POLICIES: Policy[] = [
  policy(5001, '17030212', 'Marine Cargo', 605_000, 625_000, 22),
  policy(5002, '4631092', 'General Liability', 165_000, 175_000, 55),
  policy(5003, '9182371', 'Workers Comp', 0, 75_000, null, 'Pending'),
  policy(5004, '5274936', 'Umbrella', 250_000, 275_000, 78),
];

export const WINNABILITY: Winnability = {
  id: 103,
  accountId: 103,
  history: [
    { label: 'Jan', value: 70 },
    { label: 'Now', value: 82 },
  ],
  position: { topCompetitor: 88 },
  increasing: [{ id: 1, label: 'Brokers relationship', impact: 28 }],
  decreasing: [{ id: 1, label: 'Premium pricing', impact: -24 }],
  recommendations: [
    {
      id: 1,
      title: 'Offer 5% premium discount in exchange for 3-year commitment',
      description: 'Historical win rate increases 24% with multi-year commitments.',
      applied: false,
    },
  ],
};

export const MESSAGES: Message[] = [
  {
    id: 1,
    accountId: 103,
    subject: 'Policy Renewal - Auto Insurance 5/15/25',
    from: 'Michael Roberts',
    sentAt: '2025-04-05T09:00:00Z',
    tag: 'New',
    body: 'Hello Arthur, the current policy expires on 6/30/2024.',
    attachments: [{ id: 1, name: 'policy.pdf', sizeKb: 120 }],
    replies: [],
  },
  {
    id: 2,
    accountId: 103,
    subject: 'New Business: BPM Real Estate Group, LLC',
    from: 'Isabel Kreller',
    sentAt: '2025-02-28T09:00:00Z',
    tag: null,
    body: 'Hello Arthur, I am pleased to present a submission.',
    attachments: [],
    replies: [],
  },
];

/** Accounts of the segment: the market average of 82 and 54 is 68. */
export const SEGMENT_ACCOUNTS = [ACCOUNT, { ...ACCOUNT, id: 111, winnabilityScore: 54 }];

/** Choices of the add account form. */
export const OPTIONS: AccountOptions = {
  segments: ['Retail', 'Shipping/Logistics'],
  lines: ['Marine Cargo', 'Property'],
  brokers: ['Lockton', 'Marsh McLennan'],
  underwriters: ['Arthur Reed', 'Kate Johnson'],
};
