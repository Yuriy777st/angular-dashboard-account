import { TestBed } from '@angular/core/testing';
import { Icon } from './icon';

describe('Icon', () => {
  it('renders the named sprite symbol at the requested size, hidden from assistive tech', async () => {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', 'search');
    fixture.componentRef.setInput('size', 32);
    await fixture.whenStable();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');

    expect(svg?.querySelector('use')?.getAttribute('href')).toBe('icons/sprite.svg#search');
    expect(svg?.getAttribute('width')).toBe('32');
    expect(svg?.getAttribute('height')).toBe('32');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('uses a 20px size by default', async () => {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', 'home');
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('svg')?.getAttribute('width')).toBe(
      '20',
    );
  });
});
