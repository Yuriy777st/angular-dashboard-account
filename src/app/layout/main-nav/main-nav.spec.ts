import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MainNav } from './main-nav';
import { NAV_ITEMS } from './nav-items';

@Component({ imports: [MainNav], template: '<app-main-nav />' })
class Host {}

describe('MainNav', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'dashboard', component: Host },
          { path: 'accounts/:id', component: Host },
        ]),
      ],
    });
  });

  const links = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLAnchorElement>('a'));

  it('renders every section as a link inside a labelled navigation landmark', async () => {
    const harness = await RouterTestingHarness.create('/dashboard');
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('nav')?.getAttribute('aria-label')).toBe('Main');
    expect(links(root).map((a) => a.textContent?.trim())).toEqual(NAV_ITEMS.map((i) => i.label));
  });

  it('marks the section of the current URL as the current page', async () => {
    const harness = await RouterTestingHarness.create('/accounts/103');
    const root = harness.routeNativeElement as HTMLElement;

    const current = links(root).filter((a) => a.getAttribute('aria-current') === 'page');
    expect(current.map((a) => a.textContent?.trim())).toEqual(['Accounts']);
  });

  it('hides the scroll buttons when all items fit', async () => {
    const harness = await RouterTestingHarness.create('/dashboard');
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('button[aria-label^="Scroll navigation"]')).toBeNull();
  });
});
