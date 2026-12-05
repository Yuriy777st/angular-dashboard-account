import { TestBed } from '@angular/core/testing';
import { Policy } from '../../../core/models/policy.model';
import { LoadState } from '../../../core/state/load-state';
import { POLICIES } from '../testing/account-fixtures';
import { PoliciesStrip } from './policies-strip';

describe('PoliciesStrip', () => {
  function render(state: LoadState<Policy[]>) {
    const fixture = TestBed.createComponent(PoliciesStrip);
    fixture.componentRef.setInput('state', state);
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  it('shows a card per policy with premium and effective date', () => {
    const { root } = render({ status: 'ready', data: POLICIES });

    const cards = root.querySelectorAll('.policy');
    expect(cards.length).toBe(4);
    expect(cards[0].textContent).toContain('Marine Cargo');
    expect(cards[0].textContent).toContain('$625,000');
    expect(cards[0].textContent).toContain('6/30/2026');
    expect(cards[2].textContent).toContain('Eff. date: —');
  });

  it('offers a retry when loading fails', () => {
    const { fixture, root } = render({ status: 'error' });
    let retried = false;
    fixture.componentInstance.retry.subscribe(() => (retried = true));

    root.querySelector<HTMLButtonElement>('app-state-message button')?.click();
    expect(retried).toBe(true);
  });
});
