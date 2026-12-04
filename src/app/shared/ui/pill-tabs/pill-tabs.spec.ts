import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PillTab, PillTabs } from './pill-tabs';

@Component({
  imports: [PillTabs],
  template: `
    <app-pill-tabs label="Work queue" [tabs]="tabs" [(selected)]="selected">
      <ng-template let-tab
        ><p class="content">Rows of {{ tab }}</p></ng-template
      >
    </app-pill-tabs>
  `,
})
class Host {
  readonly tabs: PillTab[] = [
    { value: 'assigned', label: 'Assigned to me', count: 12 },
    { value: 'pending', label: 'Pending Review', count: 8 },
    { value: 'referrals', label: 'Referrals' },
  ];
  readonly selected = signal('assigned');
}

describe('PillTabs', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const tabs = () => Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]'));
    const visibleContent = () =>
      Array.from(root.querySelectorAll('[role="tabpanel"]:not([inert]) .content')).map((p) =>
        p.textContent?.trim(),
      );
    return { fixture, root, tabs, visibleContent };
  }

  it('renders a labelled tab list with counts and only the selected panel', async () => {
    const { root, tabs, visibleContent } = await setup();

    expect(root.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Work queue');
    expect(tabs().map((t) => t.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Assigned to me (12)',
      'Pending Review (8)',
      'Referrals',
    ]);
    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(visibleContent()).toEqual(['Rows of assigned']);
  });

  it('selects a tab on click and writes the selection back to the parent', async () => {
    const { fixture, tabs, visibleContent } = await setup();

    tabs()[2].click();
    await fixture.whenStable();

    expect(fixture.componentInstance.selected()).toBe('referrals');
    expect(tabs()[2].getAttribute('aria-selected')).toBe('true');
    expect(visibleContent()).toEqual(['Rows of referrals']);
  });

  it('moves between tabs with the arrow keys', async () => {
    const { fixture, root, tabs } = await setup();
    const list = root.querySelector<HTMLElement>('[role="tablist"]');

    tabs()[0].focus();
    list?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();

    expect(fixture.componentInstance.selected()).toBe('pending');
    expect(tabs().map((t) => t.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
  });
});
