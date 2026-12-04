import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoadState } from '../../../core/state/load-state';
import { WorkQueueRow } from '../dashboard-store';
import { WorkQueue } from './work-queue';

const row = (id: number, queue: WorkQueueRow['queue'], accountName: string) =>
  ({
    id,
    queue,
    accountId: 100 + id,
    accountName,
    line: 'Cyber Liability',
    type: 'Underwriter Referral',
    status: 'New',
    createdAt: '2025-04-16',
    originator: 'Sam Masters',
  }) as WorkQueueRow;

describe('WorkQueue', () => {
  async function setup(state: LoadState<WorkQueueRow[]>) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(WorkQueue);
    fixture.componentRef.setInput('state', state);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const tabs = () =>
      Array.from(root.querySelectorAll('[role="tab"]')).map((t) =>
        t.textContent?.replace(/\s+/g, ' ').trim(),
      );
    const accounts = () =>
      Array.from(root.querySelectorAll('[role="tabpanel"]:not([inert]) tbody a')).map((a) =>
        a.textContent?.trim(),
      );
    return { fixture, root, tabs, accounts };
  }

  it('counts the items of every queue and lists the selected one', async () => {
    const { fixture, root, tabs, accounts } = await setup({
      status: 'ready',
      data: [
        row(1, 'assigned', 'NAMEX Tech Solutions'),
        row(2, 'assigned', 'Maritime Logistics Corp'),
        row(3, 'referrals', 'GreenField Energy Ltd'),
      ],
    });

    expect(tabs()).toEqual(['Assigned to me (2)', 'Pending Review (0)', 'Referrals (1)']);
    expect(accounts()).toEqual(['NAMEX Tech Solutions', 'Maritime Logistics Corp']);
    expect(root.querySelector('tbody a')?.getAttribute('href')).toBe('/accounts/101');

    root.querySelectorAll<HTMLElement>('[role="tab"]')[2].click();
    await fixture.whenStable();
    expect(accounts()).toEqual(['GreenField Energy Ltd']);
  });

  it('shows an empty queue as such', async () => {
    const { fixture, root } = await setup({ status: 'ready', data: [] });
    root.querySelectorAll<HTMLElement>('[role="tab"]')[1].click();
    await fixture.whenStable();

    expect(
      root.querySelector('[role="tabpanel"]:not([inert]) [role="status"]')?.textContent,
    ).toContain('This queue has no items.');
  });

  it('hides counters while loading and offers a retry after an error', async () => {
    const { fixture, root, tabs } = await setup({ status: 'loading' });
    expect(tabs()).toEqual(['Assigned to me', 'Pending Review', 'Referrals']);
    expect(root.querySelector('[aria-busy="true"]')).not.toBeNull();

    let retried = 0;
    fixture.componentInstance.retry.subscribe(() => retried++);
    fixture.componentRef.setInput('state', { status: 'error' });
    await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('[role="alert"] button')?.click();

    expect(retried).toBe(1);
  });
});
