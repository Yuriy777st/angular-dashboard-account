import { TestBed } from '@angular/core/testing';
import { QuickActions } from './quick-actions';

describe('QuickActions', () => {
  async function setup(canEdit: boolean) {
    const fixture = TestBed.createComponent(QuickActions);
    fixture.componentRef.setInput('canEdit', canEdit);
    const runs: string[] = [];
    fixture.componentInstance.run.subscribe((action) => runs.push(action));
    await fixture.whenStable();
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
    );
    return { fixture, buttons, runs };
  }

  it('runs an action for an underwriter', async () => {
    const { buttons, runs } = await setup(true);

    buttons[0].click();

    expect(buttons.map((b) => b.textContent?.trim())).toEqual([
      'New Submission',
      'Quote Builder',
      'Risk Models',
      'Documents Upload',
    ]);
    expect(runs).toEqual(['New Submission']);
  });

  it('keeps the actions focusable but inert for a viewer, and says why', async () => {
    const { fixture, buttons, runs } = await setup(false);

    buttons[1].click();

    expect(runs).toEqual([]);
    expect(buttons[1].getAttribute('aria-disabled')).toBe('true');
    const hint = (fixture.nativeElement as HTMLElement).querySelector(
      `#${buttons[1].getAttribute('aria-describedby')}`,
    );
    expect(hint?.textContent).toContain('Read-only role');
  });
});
