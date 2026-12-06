import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DiscardConfirm } from './discard-confirm';

@Component({
  selector: 'app-discard-host',
  imports: [DiscardConfirm],
  template: '<input id="field" /><app-discard-confirm />',
})
class Host {
  readonly confirm = viewChild.required(DiscardConfirm);
}

describe('DiscardConfirm', () => {
  async function setUp() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const field = host.querySelector<HTMLInputElement>('#field');
    field?.focus();
    const button = (name: string) =>
      Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes(name));
    return { fixture, host, field, button };
  }

  afterEach(() => document.body.querySelectorAll('app-discard-host').forEach((el) => el.remove()));

  it('shows nothing until asked', async () => {
    const { host } = await setUp();

    expect(host.textContent).not.toContain('Discard your changes?');
  });

  it('asks, focuses "Keep editing", and keeping returns focus to where it was', async () => {
    const { fixture, host, field, button } = await setUp();

    const answer = fixture.componentInstance.confirm().ask();
    await fixture.whenStable();
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Discard your changes?');
    expect(document.activeElement).toBe(button('Keep editing'));
    // Asking again while the question is shown gives the same answer.
    expect(fixture.componentInstance.confirm().ask()).toBe(answer);

    button('Keep editing')?.click();
    expect(await answer).toBe(false);
    await fixture.whenStable();
    expect(host.textContent).not.toContain('Discard your changes?');
    expect(document.activeElement).toBe(field);
  });

  it('resolves true when the changes are discarded', async () => {
    const { fixture, button } = await setUp();

    const answer = fixture.componentInstance.confirm().ask();
    await fixture.whenStable();
    button('Discard')?.click();

    expect(await answer).toBe(true);
  });
});
