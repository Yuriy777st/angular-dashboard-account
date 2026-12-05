import { TestBed } from '@angular/core/testing';
import { ACCOUNT } from '../testing/account-fixtures';
import { AccountStatus } from './account-status';

describe('AccountStatus', () => {
  it('marks the stages before the current one as done, and lists compliance', () => {
    const fixture = TestBed.createComponent(AccountStatus);
    fixture.componentRef.setInput('account', ACCOUNT);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('.step--done').length).toBe(5);
    expect(root.querySelector('[aria-current="step"]')?.textContent).toContain('Renew');
    const checks = Array.from(root.querySelectorAll('.check')).map((li) =>
      li.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(checks).toEqual(['KYC verification , done', 'Regulatory approval , outstanding']);
  });
});
