import { TestBed } from '@angular/core/testing';
import { NewsItem } from '../../../core/models/market.model';
import { MarketIntelligence } from './market-intelligence';

describe('MarketIntelligence', () => {
  it('lists the three newest items with their impact as text', async () => {
    const news = [
      { id: 1, title: 'Rate hardening in Cyber market', severity: 'high' },
      { id: 2, title: 'New capacity entering Marine market', severity: 'medium' },
      { id: 3, title: 'Environmental regulatory changes in CA', severity: 'info' },
      { id: 4, title: 'Older news', severity: 'info' },
    ] as NewsItem[];
    const fixture = TestBed.createComponent(MarketIntelligence);
    fixture.componentRef.setInput('state', { status: 'ready', data: news });
    await fixture.whenStable();

    const items = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('li')).map(
      (li) => li.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(items).toEqual([
      'High impact: Rate hardening in Cyber market',
      'Medium impact: New capacity entering Marine market',
      'Information: Environmental regulatory changes in CA',
    ]);
  });
});
