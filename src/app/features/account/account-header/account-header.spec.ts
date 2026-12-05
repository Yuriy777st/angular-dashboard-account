import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ACCOUNT } from '../testing/account-fixtures';
import { AccountHeader } from './account-header';

describe('AccountHeader', () => {
  it('shows breadcrumbs, the account facts and its alerts', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AccountHeader);
    fixture.componentRef.setInput('account', ACCOUNT);
    const actions: string[] = [];
    fixture.componentInstance.action.subscribe((label) => actions.push(label));
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    const crumbs = root.querySelectorAll('nav[aria-label="Breadcrumb"] li');
    expect(Array.from(crumbs).map((li) => li.textContent?.trim())).toEqual([
      'Dashboard',
      'Accounts',
      'Maritime Logistics Corp',
    ]);
    expect(crumbs[2].querySelector('[aria-current="page"]')).not.toBeNull();
    expect(root.querySelector('h1')?.textContent).toBe('Maritime Logistics Corp');
    expect(root.querySelector('address')?.textContent).toContain('Seattle, WA');
    expect(root.querySelector('.facts')?.textContent).toContain('Kate Johnson');

    root.querySelector<HTMLButtonElement>('.attention button')?.click();
    expect(actions).toEqual(['Review details']);
  });
});
