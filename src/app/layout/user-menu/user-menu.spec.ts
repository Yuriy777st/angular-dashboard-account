import { TestBed } from '@angular/core/testing';
import { Session } from '../../core/auth/session';
import { Toaster } from '../../core/notifications/toaster';
import { UserMenu } from './user-menu';

describe('UserMenu', () => {
  beforeEach(() => localStorage.clear());

  async function openMenu() {
    const fixture = TestBed.createComponent(UserMenu);
    fixture.componentRef.setInput('user', {
      id: 1,
      firstName: 'Arthur',
      lastName: 'Reed',
      title: 'Senior Underwriter',
    });
    await fixture.whenStable();
    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.avatar',
    );
    trigger?.click();
    await fixture.whenStable();
    return { fixture, trigger };
  }

  const menuItems = () =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));

  it('shows the initials and the current role as checked', async () => {
    const { trigger } = await openMenu();

    // Visible initials first, so the accessible name contains the visible label.
    expect(trigger?.textContent?.replace(/\s+/g, ' ').trim()).toBe('AR, Arthur Reed: user menu');
    expect(menuItems().map((i) => i.getAttribute('aria-checked'))).toEqual(['true', 'false']);
  });

  it('switches to the viewer role and confirms it with a toast', async () => {
    const { fixture } = await openMenu();

    menuItems()[1].click();
    await fixture.whenStable();

    expect(TestBed.inject(Session).role()).toBe('viewer');
    expect(
      TestBed.inject(Toaster)
        .toasts()
        .map((t) => t.message),
    ).toEqual(['Role switched to Viewer (read only).']);
    expect((fixture.nativeElement as HTMLElement).querySelector('.role-badge')).not.toBeNull();
  });
});
