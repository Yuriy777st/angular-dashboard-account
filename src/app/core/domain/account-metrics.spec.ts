import { Policy } from '../models/policy.model';
import {
  exposureDistribution,
  factorScale,
  marketAverage,
  policyTotals,
  premiumGrowth,
  rateChange,
} from './account-metrics';

const policy = (
  line: string,
  expiringPremium: number,
  renewalPremium: number,
  lossRatio: number | null,
): Policy =>
  ({
    line,
    expiringTech: expiringPremium * 0.97,
    expiringPremium,
    renewalToTech: renewalPremium * 0.98,
    renewalTech: renewalPremium * 0.99,
    renewalPremium,
    lossRatio,
  }) as Policy;

/** Policies of Maritime Logistics Corp, as in the mockup. */
const maritime = [
  policy('Marine Cargo', 605_000, 625_000, 22),
  policy('General Liability', 165_000, 175_000, 55),
  policy('Workers Comp', 0, 75_000, null),
  policy('Umbrella', 250_000, 275_000, 78),
];

describe('account metrics', () => {
  it('splits exposure by line without umbrella, as in the mockup', () => {
    expect(exposureDistribution(maritime).map((s) => [s.line, s.percent])).toEqual([
      ['Marine Cargo', 71.4],
      ['General Liability', 20],
      ['Workers Comp', 8.6],
    ]);
    expect(exposureDistribution([])).toEqual([]);
  });

  it('computes premium growth year over year', () => {
    expect(premiumGrowth(maritime)).toBe(12.7);
    expect(premiumGrowth([policy('Workers Comp', 0, 75_000, null)])).toBeNull();
  });

  it('computes the rate change of a renewal, none for new business', () => {
    expect(rateChange(maritime[0])).toBe(3.3);
    expect(rateChange(maritime[1])).toBe(6.1);
    expect(rateChange(maritime[2])).toBeNull();
  });

  it('totals the policies, weighting the loss ratio by premium', () => {
    const totals = policyTotals(maritime);

    expect(totals.count).toBe(4);
    expect(totals.expiringPremium).toBe(1_020_000);
    expect(totals.renewalPremium).toBe(1_150_000);
    // Like for like: (625 + 175 + 275) / (605 + 165 + 250) - 1
    expect(totals.rateChange).toBe(5.4);
    // (22×625 + 55×175 + 78×275) / (625 + 175 + 275)
    expect(totals.lossRatio).toBe(41.7);
    expect(policyTotals([]).lossRatio).toBeNull();
  });

  it('averages winnability over the accounts of the same segment', () => {
    const accounts = [
      { segment: 'Shipping/Logistics', winnabilityScore: 82 },
      { segment: 'Shipping/Logistics', winnabilityScore: 54 },
      { segment: 'Retail', winnabilityScore: 81 },
    ];

    expect(marketAverage(accounts, 'Shipping/Logistics')).toBe(68);
    expect(marketAverage(accounts, 'Aviation')).toBeNull();
  });

  it('scales factor bars to the strongest factor of both lists', () => {
    const scale = factorScale(
      [{ id: 1, label: 'Brokers relationship', impact: 28 }],
      [{ id: 1, label: 'Premium pricing', impact: -14 }],
    );

    expect(scale({ id: 1, label: 'x', impact: 28 })).toBe(100);
    expect(scale({ id: 2, label: 'y', impact: -14 })).toBe(50);
  });
});
