import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Truncate } from './truncate';

@Component({
  imports: [Truncate],
  template: `<span appTruncate>Alliance Healthcare Systems</span>`,
})
class Host {}

describe('Truncate', () => {
  // jsdom does not measure ranges; one test adds a fake measurement.
  afterEach(() => delete (Range.prototype as Partial<Range>).getBoundingClientRect);

  async function setup(scrollWidth: number, clientWidth: number) {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const span = (fixture.nativeElement as HTMLElement).querySelector('span') as HTMLElement;
    // jsdom has no layout: fake the measured widths.
    Object.defineProperty(span, 'scrollWidth', { value: scrollWidth });
    Object.defineProperty(span, 'clientWidth', { value: clientWidth });
    return span;
  }

  it('shows the full text as a tooltip when the text is cut', async () => {
    const span = await setup(240, 160);

    span.dispatchEvent(new MouseEvent('mouseenter'));

    expect(span.classList).toContain('truncate');
    expect(span.title).toBe('Alliance Healthcare Systems');
  });

  it('shows the tooltip when the text is cut by less than a whole pixel', async () => {
    // scrollWidth and clientWidth round both to 159, but the ellipsis is shown.
    const span = await setup(159, 159);
    vi.spyOn(span, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 158.91, 20));
    Object.defineProperty(Range.prototype, 'getBoundingClientRect', {
      value: () => new DOMRect(0, 0, 159.23, 20),
      configurable: true,
    });

    span.dispatchEvent(new MouseEvent('mouseenter'));

    expect(span.title).toBe('Alliance Healthcare Systems');
  });

  it('adds no tooltip when the text fits', async () => {
    const span = await setup(160, 160);

    span.dispatchEvent(new FocusEvent('focusin'));

    expect(span.hasAttribute('title')).toBe(false);
  });
});
