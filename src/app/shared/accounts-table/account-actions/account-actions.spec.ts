import { Clipboard } from '@angular/cdk/clipboard';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Toaster } from '../../../core/notifications/toaster';
import { AccountActions } from './account-actions';

@Component({ template: '' })
class AccountStub {}

describe('AccountActions', () => {
  async function openMenu() {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'accounts/:id', component: AccountStub }])],
    });
    const fixture = TestBed.createComponent(AccountActions);
    fixture.componentRef.setInput('accountId', 103);
    fixture.componentRef.setInput('accountName', 'Maritime Logistics Corp');
    await fixture.whenStable();
    const trigger = (fixture.nativeElement as HTMLElement).querySelector('button');
    trigger?.click();
    await fixture.whenStable();
    const item = (text: string) =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
        (el) => el.textContent?.trim() === text,
      );
    return { trigger, item };
  }

  it('names the trigger after the account', async () => {
    const { trigger } = await openMenu();

    expect(trigger?.getAttribute('aria-label')).toBe('Actions for Maritime Logistics Corp');
  });

  it('opens the account', async () => {
    const { item } = await openMenu();

    item('Open account')?.click();
    await new Promise((resolve) => setTimeout(resolve));

    expect(TestBed.inject(Router).url).toBe('/accounts/103');
  });

  it('copies an absolute link to the account and confirms it', async () => {
    const { item } = await openMenu();
    const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);

    item('Copy account link')?.click();

    expect(copy).toHaveBeenCalledWith(new URL('accounts/103', document.baseURI).href);
    expect(
      TestBed.inject(Toaster)
        .toasts()
        .map((t) => t.message),
    ).toEqual(['Link to Maritime Logistics Corp copied.']);
  });
});
