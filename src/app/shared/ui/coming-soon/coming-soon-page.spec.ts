import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ComingSoonPage } from './coming-soon-page';

describe('ComingSoonPage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'brokers', data: { heading: 'Brokers' }, component: ComingSoonPage }],
          // Mirrors the app config, which binds route data to inputs.
          withComponentInputBinding(),
        ),
      ],
    });
  });

  it('shows the section heading from the route data and links back to the dashboard', async () => {
    const harness = await RouterTestingHarness.create('/brokers');
    const host = harness.routeNativeElement as HTMLElement;

    expect(host.querySelector('h1')?.textContent?.trim()).toBe('Brokers');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/dashboard');
  });

  it('uses a generic heading when none is given', async () => {
    const fixture = TestBed.createComponent(ComingSoonPage);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent?.trim()).toBe(
      'Coming soon',
    );
  });
});
