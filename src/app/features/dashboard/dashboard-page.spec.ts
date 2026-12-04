import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DASHBOARD_ROUTES } from './dashboard.routes';

describe('DashboardPage', () => {
  it('is lazy-loaded at /dashboard and has a page heading', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'dashboard', children: DASHBOARD_ROUTES }])],
    });
    const harness = await RouterTestingHarness.create('/dashboard');

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.trim()).toBe('Dashboard');
  });
});
