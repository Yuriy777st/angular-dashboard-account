import { TestBed } from '@angular/core/testing';
import { PortfolioGoals as Goals } from '../../../core/models/market.model';
import { PortfolioGoals } from './portfolio-goals';

const goals: Goals = {
  lossRatio: { current: 48.2, target: 55, change: -6.8 },
  renewalRetention: { current: 88, targetMin: 85, targetMax: 90 },
  newBusiness: { current: 8_100_000, target: 12_000_000 },
  annualGwp: { current: 28_400_000, target: 42_000_000 },
};

describe('PortfolioGoals', () => {
  async function meters(data: Goals) {
    const fixture = TestBed.createComponent(PortfolioGoals);
    fixture.componentRef.setInput('state', { status: 'ready', data });
    await fixture.whenStable();
    return Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('[role="meter"]'),
    ).map((m) => [m.getAttribute('aria-label'), m.getAttribute('aria-valuetext')]);
  }

  it('describes every goal against its target', async () => {
    expect(await meters(goals)).toEqual([
      ['Portfolio loss ratio', '48.2%, target 55% or lower, on target, -6.8% against last period'],
      ['Renewal retention', '88%, target 85 to 90%, on target'],
      ['New business target', '$8.1M of $12M, 68%'],
      ['Annual GWP target', '$28.4M of $42M, 68%'],
    ]);
  });

  it('flags goals that are off target', async () => {
    const [lossRatio, retention] = await meters({
      ...goals,
      lossRatio: { current: 61, target: 55, change: 2.5 },
      renewalRetention: { current: 80, targetMin: 85, targetMax: 90 },
    });

    expect(lossRatio[1]).toBe('61%, target 55% or lower, above target, +2.5% against last period');
    expect(retention[1]).toBe('80%, target 85 to 90%, below target');
  });
});
