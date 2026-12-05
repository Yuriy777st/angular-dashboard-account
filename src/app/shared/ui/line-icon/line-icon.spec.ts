import { TestBed } from '@angular/core/testing';
import { LineIcon, lineStyle } from './line-icon';

describe('LineIcon', () => {
  function render(line: string, filled = false) {
    const fixture = TestBed.createComponent(LineIcon);
    fixture.componentRef.setInput('line', line);
    fixture.componentRef.setInput('filled', filled);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('gives each line of the mockup its own icon and color', () => {
    expect(
      ['Marine Cargo', 'General Liability', 'Workers Comp', 'Property', 'Umbrella'].map(lineStyle),
    ).toEqual([
      { icon: 'ship', tone: 'blue' },
      { icon: 'shield-check', tone: 'green' },
      { icon: 'shield-user', tone: 'purple' },
      { icon: 'building', tone: 'yellow' },
      { icon: 'umbrella', tone: 'red' },
    ]);
    expect(lineStyle('Unknown line').icon).toBe('file-text');
  });

  it('renders a decorative stroke icon or a filled disc', () => {
    const plain = render('Umbrella');
    expect(plain.getAttribute('aria-hidden')).toBe('true');
    expect(plain.classList).toContain('tone-red');
    expect(plain.querySelector('use')?.getAttribute('href')).toBe('icons/sprite.svg#umbrella');

    expect(render('Marine Cargo', true).classList).toContain('filled');
  });
});
