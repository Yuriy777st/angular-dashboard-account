import { TestBed } from '@angular/core/testing';
import { Recommendation } from '../../../core/models/winnability.model';
import { WINNABILITY } from '../testing/account-fixtures';
import { WinnabilityPanel } from './winnability-panel';

describe('WinnabilityPanel', () => {
  function render(canEdit: boolean, marketAverage: number | null = 68) {
    const fixture = TestBed.createComponent(WinnabilityPanel);
    fixture.componentRef.setInput('state', { status: 'ready', data: WINNABILITY });
    fixture.componentRef.setInput('score', 82);
    fixture.componentRef.setInput('marketAverage', marketAverage);
    fixture.componentRef.setInput('canEdit', canEdit);
    const applied: Recommendation[] = [];
    fixture.componentInstance.apply.subscribe((item) => applied.push(item));
    fixture.detectChanges();
    return { root: fixture.nativeElement as HTMLElement, applied };
  }

  it('shows the score, the position against the market and the factors', () => {
    const { root } = render(true);

    expect(root.querySelector('.overall')?.textContent).toContain('82%');
    const position = root.querySelector('app-bar-list')?.textContent ?? '';
    expect(position).toMatch(/Your score:?\s*82%/);
    expect(position).toMatch(/Market Avg:?\s*68%/);
    expect(position).toMatch(/Top competitor:?\s*88%/);
    expect(root.textContent).toContain('+28%');
    expect(root.textContent).toContain('-24%');
  });

  it('leaves out the market average until it is known', () => {
    expect(render(true, null).root.querySelector('app-bar-list')?.textContent).not.toContain(
      'Market Avg',
    );
  });

  it('applies a recommendation, but not for a read-only role', () => {
    const editor = render(true);
    editor.root.querySelector<HTMLButtonElement>('.apply')?.click();
    expect(editor.applied.map((item) => item.id)).toEqual([1]);

    const viewer = render(false);
    const button = viewer.root.querySelector<HTMLButtonElement>('.apply') as HTMLButtonElement;
    button.click();
    expect(viewer.applied).toEqual([]);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(viewer.root.querySelector('#apply-hint')?.textContent).toContain('Read-only role');
  });
});
