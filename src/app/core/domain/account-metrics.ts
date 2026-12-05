import { Account } from '../models/account.model';
import { Policy } from '../models/policy.model';
import { WinnabilityFactor } from '../models/winnability.model';

/*
 * Aggregations for the Account screen, computed on the client from raw API data
 * (policies, accounts). Pure functions, so they are easy to test and reuse.
 */

/** Lines left out of the exposure split: umbrella cover sits on top of the other lines. */
export const EXCESS_LINES: readonly string[] = ['Umbrella'];

export interface ExposureShare {
  line: string;
  premium: number;
  /** Share of the total, %, one decimal. */
  percent: number;
}

/** Renewal premium per line as a share of the total, largest first; umbrella excluded. */
export function exposureDistribution(policies: readonly Policy[]): ExposureShare[] {
  const byLine = new Map<string, number>();
  for (const policy of policies) {
    if (EXCESS_LINES.includes(policy.line)) continue;
    byLine.set(policy.line, (byLine.get(policy.line) ?? 0) + policy.renewalPremium);
  }
  const total = sum([...byLine.values()]);
  if (total <= 0) return [];
  return [...byLine]
    .map(([line, premium]) => ({ line, premium, percent: round1((premium / total) * 100) }))
    .sort((a, b) => b.premium - a.premium);
}

/** Year-over-year premium growth, %: all renewal premium against all expiring premium. */
export function premiumGrowth(policies: readonly Policy[]): number | null {
  const expiring = sum(policies.map((p) => p.expiringPremium));
  if (expiring <= 0) return null;
  const renewal = sum(policies.map((p) => p.renewalPremium));
  return round1(((renewal - expiring) / expiring) * 100);
}

/** Rate change of a renewal, %; `null` for new business (nothing expiring). */
export function rateChange(
  policy: Pick<Policy, 'expiringPremium' | 'renewalPremium'>,
): number | null {
  if (policy.expiringPremium <= 0) return null;
  return round1(((policy.renewalPremium - policy.expiringPremium) / policy.expiringPremium) * 100);
}

export interface PolicyTotals {
  count: number;
  expiringTech: number;
  expiringPremium: number;
  renewalToTech: number;
  renewalTech: number;
  renewalPremium: number;
  /** Like-for-like rate change of the renewing policies (new business left out), %. */
  rateChange: number | null;
  /** Loss ratio weighted by renewal premium over policies with loss history, %. */
  lossRatio: number | null;
}

/** The TOTAL row of the policies table. */
export function policyTotals(policies: readonly Policy[]): PolicyTotals {
  const total = (pick: (p: Policy) => number) => sum(policies.map(pick));
  const renewing = policies.filter((p) => p.expiringPremium > 0);
  const withLosses = policies.filter((p) => p.lossRatio !== null && p.renewalPremium > 0);
  const lossWeight = sum(withLosses.map((p) => p.renewalPremium));
  return {
    count: policies.length,
    expiringTech: total((p) => p.expiringTech),
    expiringPremium: total((p) => p.expiringPremium),
    renewalToTech: total((p) => p.renewalToTech),
    renewalTech: total((p) => p.renewalTech),
    renewalPremium: total((p) => p.renewalPremium),
    rateChange: rateChange({
      expiringPremium: sum(renewing.map((p) => p.expiringPremium)),
      renewalPremium: sum(renewing.map((p) => p.renewalPremium)),
    }),
    lossRatio:
      lossWeight > 0
        ? round1(sum(withLosses.map((p) => (p.lossRatio ?? 0) * p.renewalPremium)) / lossWeight)
        : null,
  };
}

/** Average winnability of the accounts in a segment, %, rounded; `null` if there are none. */
export function marketAverage(
  accounts: readonly Pick<Account, 'segment' | 'winnabilityScore'>[],
  segment: string,
): number | null {
  const scores = accounts.filter((a) => a.segment === segment).map((a) => a.winnabilityScore);
  return scores.length ? Math.round(sum(scores) / scores.length) : null;
}

/** Bar length of each factor, %, relative to the strongest factor of both lists. */
export function factorScale(
  ...lists: (readonly WinnabilityFactor[])[]
): (factor: WinnabilityFactor) => number {
  const max = Math.max(0, ...lists.flat().map((f) => Math.abs(f.impact)));
  return (factor) => (max > 0 ? (Math.abs(factor.impact) / max) * 100 : 0);
}

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);
const round1 = (value: number): number => Math.round(value * 10) / 10;
