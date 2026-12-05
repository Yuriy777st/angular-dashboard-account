import { ViewportScroller } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { DIALOG_ROUTE, provideScrollToTopOnPathChange, urlPath } from './scroll-to-top';

@Component({ template: '' })
class Blank {}

describe('provideScrollToTopOnPathChange', () => {
  let router: Router;
  let scrollToPosition: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    scrollToPosition = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'dashboard', component: Blank },
          {
            path: 'accounts/:id',
            component: Blank,
            children: [
              { path: '', component: Blank },
              { path: 'policies/new', component: Blank, data: { [DIALOG_ROUTE]: true } },
            ],
          },
        ]),
        provideScrollToTopOnPathChange(),
        { provide: ViewportScroller, useValue: { scrollToPosition } },
      ],
    });
    router = TestBed.inject(Router);
    await router.navigateByUrl('/dashboard');
  });

  it('scrolls to the top when the route path changes', async () => {
    await router.navigateByUrl('/accounts/103');

    expect(scrollToPosition).toHaveBeenCalledExactlyOnceWith([0, 0]);
  });

  it('keeps the scroll position when only query params change', async () => {
    await router.navigateByUrl('/dashboard?page=2');
    await router.navigateByUrl('/dashboard?page=2&sort=premium');

    expect(scrollToPosition).not.toHaveBeenCalled();
  });

  it('keeps the scroll position when a dialog route opens over the page and closes', async () => {
    await router.navigateByUrl('/accounts/103');
    scrollToPosition.mockClear();

    await router.navigateByUrl('/accounts/103/policies/new');
    await router.navigateByUrl('/accounts/103');

    expect(scrollToPosition).not.toHaveBeenCalled();
  });

  it('strips the query string and fragment from a URL', () => {
    expect(urlPath('/dashboard?page=2#table')).toBe('/dashboard');
    expect(urlPath('/accounts/103#notes')).toBe('/accounts/103');
  });
});
