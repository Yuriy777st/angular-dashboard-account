import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';

@Component({ template: '' })
class Blank {}

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'accounts/:id', component: Blank }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it('renders the shell: skip link, header, main navigation and main content area', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('a.skip-link')?.getAttribute('href')).toBe('#main');
    expect(host.querySelector('header')).not.toBeNull();
    expect(host.querySelector('nav[aria-label="Main"]')).not.toBeNull();
    expect(host.querySelector('main#main')).not.toBeNull();
  });

  it('moves focus to the main content from the skip link without leaving the page', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/accounts/103');
    const fixture = TestBed.createComponent(App);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    host.querySelector('a.skip-link')?.dispatchEvent(click);

    expect(click.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(host.querySelector('main#main'));
    expect(router.url).toBe('/accounts/103');
    fixture.nativeElement.remove();
  });
});
