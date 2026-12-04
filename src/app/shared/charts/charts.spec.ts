import { TestBed } from '@angular/core/testing';
import { TargetGauge } from '../ui/target-gauge/target-gauge';
import { BarList } from './bar-list/bar-list';
import { Sparkline, TrendPoint } from './sparkline/sparkline';

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

async function render<T>(component: new () => T, inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(component);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('Sparkline', () => {
  const points: TrendPoint[] = [
    { label: 'Jan', value: 61 },
    { label: '', value: 66 },
    { label: 'Feb', value: 64 },
    { label: 'Now', value: 82 },
  ];

  it('summarises the trend, labels the axis and offers the data as a table', async () => {
    const { host } = await render(Sparkline, { points, label: 'Winnability', unit: '%' });

    expect(host.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
      'Winnability: from 61% in Jan to 82% in Now',
    );
    expect(Array.from(host.querySelectorAll('.tick')).map(text)).toEqual(['Jan', 'Feb', 'Now']);
    const rows = Array.from(host.querySelectorAll('tbody tr')).map((row) =>
      Array.from(row.children).map(text),
    );
    expect(rows).toEqual([
      ['Jan', '61%'],
      ['—', '66%'],
      ['Feb', '64%'],
      ['Now', '82%'],
    ]);
  });

  it('draws one path through every point, highest value at the top', async () => {
    const { host } = await render(Sparkline, { points, label: 'Winnability' });
    const d = host.querySelector('path')?.getAttribute('d') ?? '';

    expect(d.match(/[ML]/g)).toHaveLength(4);
    expect(d.startsWith('M0.00 36.00')).toBe(true); // lowest value at the bottom
    expect(d.endsWith('L100.00 4.00')).toBe(true); // highest value at the top
  });

  it('shows the readout on keyboard focus and moves it with the arrow keys', async () => {
    const { fixture, host } = await render(Sparkline, { points, label: 'Winnability', unit: '%' });
    const plot = host.querySelector<HTMLElement>('[role="img"]');

    plot?.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect(text(host.querySelector('.tooltip'))).toBe('82% Now');

    plot?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    await fixture.whenStable();
    expect(text(host.querySelector('.tooltip'))).toBe('61% Jan');

    plot?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await fixture.whenStable();
    expect(text(host.querySelector('.tooltip'))).toBe('61% Jan');

    plot?.dispatchEvent(new FocusEvent('blur'));
    await fixture.whenStable();
    expect(host.querySelector('.tooltip')).toBeNull();
  });
});

describe('BarList', () => {
  it('prints every value and sizes the bars on a shared scale', async () => {
    const { host } = await render(BarList, {
      items: [
        { label: 'Your score', value: 82, emphasis: true },
        { label: 'Market Avg', value: 68 },
        { label: 'Over', value: 140, display: '140 pts' },
      ],
    });

    expect(Array.from(host.querySelectorAll('li')).map(text)).toEqual([
      'Your score: 82%',
      'Market Avg: 68%',
      'Over: 140 pts',
    ]);
    expect(
      Array.from(host.querySelectorAll<HTMLElement>('.fill')).map((f) => f.style.width),
    ).toEqual(['82%', '68%', '100%']);
    expect(host.querySelector('ul')?.classList).toContain('list--focused');
  });
});

describe('TargetGauge', () => {
  it('is one meter whose value text says what the picture shows', async () => {
    const { host } = await render(TargetGauge, {
      label: 'Portfolio loss ratio',
      zones: [
        { to: 40, tone: 'success' },
        { to: 60, tone: 'warning' },
        { to: 100, tone: 'danger' },
      ],
      value: 48.2,
      valueLabel: '48.2%',
      target: 55,
      targetLabel: 'TG:55%',
      caption: '-6.8% (good)',
      valueText: '48.2%, target 55%, 6.8 points better',
    });

    expect(host.getAttribute('role')).toBe('meter');
    expect(host.getAttribute('aria-valuenow')).toBe('48.2');
    expect(host.getAttribute('aria-valuetext')).toBe('48.2%, target 55%, 6.8 points better');
    expect(host.querySelector('.gauge')?.getAttribute('aria-hidden')).toBe('true');
    expect(
      Array.from(host.querySelectorAll<HTMLElement>('.zone')).map((z) => z.style.flexBasis),
    ).toEqual(['40%', '20%', '40%']);
    expect(host.querySelector<HTMLElement>('.gauge__value')?.style.left).toBe('48.2%');
    expect(host.querySelector<HTMLElement>('.gauge__target')?.style.left).toBe('55%');
    expect(host.querySelector('.marker--target')).not.toBeNull();
  });

  it('maps values onto a partial scale and centres a target range', async () => {
    const { host } = await render(TargetGauge, {
      label: 'Renewal retention',
      zones: [
        { to: 75, tone: 'danger' },
        { to: 85, tone: 'warning' },
        { to: 90, tone: 'success' },
        { to: 100, tone: 'warning' },
      ],
      min: 70,
      max: 100,
      value: 88,
      valueLabel: '88%',
      target: 85,
      targetTo: 90,
      targetLabel: 'TG:85-90%',
      valueText: '88%, on target',
    });

    expect(host.querySelector<HTMLElement>('.gauge__value')?.style.left).toBe('60%');
    expect(host.querySelector<HTMLElement>('.gauge__target')?.style.left).toBe('58.3333%');
    // A target range is shown by its label alone.
    expect(host.querySelector('.marker--target')).toBeNull();
  });
});
