import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Toaster } from '../notifications/toaster';
import { roleGuard } from './role-guard';
import { Session } from './session';

@Component({ template: '' })
class Blank {}

describe('roleGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'accounts/:id',
            component: Blank,
            children: [
              {
                path: 'policies/new',
                component: Blank,
                canActivate: [roleGuard('underwriter')],
              },
            ],
          },
          { path: 'dashboard', component: Blank },
          {
            path: 'new-account',
            outlet: 'modal',
            component: Blank,
            canActivate: [roleGuard('underwriter')],
          },
        ]),
      ],
    });
  });

  it('lets an underwriter open the guarded route', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/accounts/103/policies/new');

    expect(TestBed.inject(Router).url).toBe('/accounts/103/policies/new');
    expect(TestBed.inject(Toaster).toasts()).toEqual([]);
  });

  it('redirects a viewer to the parent route with an error toast', async () => {
    TestBed.inject(Session).setRole('viewer');

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/accounts/103/policies/new');

    expect(TestBed.inject(Router).url).toBe('/accounts/103');
    expect(
      TestBed.inject(Toaster)
        .toasts()
        .map((t) => t.kind),
    ).toEqual(['error']);
  });

  it('keeps a viewer on the page under a guarded secondary outlet route', async () => {
    TestBed.inject(Session).setRole('viewer');

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/dashboard(modal:new-account)?status=Active');

    expect(TestBed.inject(Router).url).toBe('/dashboard?status=Active');
  });
});
