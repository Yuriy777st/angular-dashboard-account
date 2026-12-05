import { TestBed } from '@angular/core/testing';
import { ACCOUNT } from '../testing/account-fixtures';
import { PerformanceMetrics } from './performance-metrics';

describe('PerformanceMetrics', () => {
  function render(premiumGrowth: number | null, loading = false) {
    const fixture = TestBed.createComponent(PerformanceMetrics);
    fixture.componentRef.setInput('account', ACCOUNT);
    fixture.componentRef.setInput('premiumGrowth', premiumGrowth);
    fixture.componentRef.setInput('exposure', [
      { line: 'Marine Cargo', premium: 625_000, percent: 71.4 },
    ]);
    fixture.componentRef.setInput('loading', loading);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows winnability, loss ratio against target, growth and exposure', () => {
    const text = render(12.7).textContent ?? '';

    expect(text).toContain('Very Strong');
    expect(text).toContain('25%');
    expect(text).toContain('vs 42% target');
    expect(text).toContain('12.7%');
    expect(text).toContain('$123M vs $150M Target');
    expect(text).toContain('Marine Cargo');
  });

  it('shows placeholders while policies load, and a dash with nothing to compare', () => {
    expect(render(null, true).querySelectorAll('app-skeleton').length).toBe(2);
    expect(render(null).textContent).toContain('no renewals yet');
  });
});
