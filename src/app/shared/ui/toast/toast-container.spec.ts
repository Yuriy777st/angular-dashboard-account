import { TestBed } from '@angular/core/testing';
import { Toaster } from '../../../core/notifications/toaster';
import { ToastContainer } from './toast-container';

describe('ToastContainer', () => {
  it('renders toasts with the right live-region role and dismisses them on click', async () => {
    const fixture = TestBed.createComponent(ToastContainer);
    const toaster = TestBed.inject(Toaster);
    const host = fixture.nativeElement as HTMLElement;

    toaster.error('Save failed');
    toaster.success('Policy saved');
    await fixture.whenStable();

    const toasts = Array.from(host.querySelectorAll('.toast'));
    const rendered = toasts.map((t) => [
      t.getAttribute('role'),
      t.querySelector('.toast__message')?.textContent?.trim(),
    ]);
    expect(rendered).toEqual([
      ['alert', 'Save failed'],
      ['status', 'Policy saved'],
    ]);

    host.querySelector<HTMLButtonElement>('button[aria-label="Dismiss notification"]')?.click();
    await fixture.whenStable();

    expect(host.querySelectorAll('.toast')).toHaveLength(1);
    expect(toaster.toasts().map((t) => t.message)).toEqual(['Policy saved']);
  });
});
