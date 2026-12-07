import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { NavigationProgress, PROGRESS_DELAY_MS } from './navigation-progress';

@Component({ template: '' })
class Page {}

describe('NavigationProgress', () => {
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  it('shows a progress bar while a slow navigation resolves, and hides it when it ends', async () => {
    const release = new Subject<boolean>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: Page },
          { path: 'slow', component: Page, resolve: { data: () => release } },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(NavigationProgress);
    const bar = () => (fixture.nativeElement as HTMLElement).querySelector('[role="progressbar"]');
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    await fixture.whenStable();

    // The navigation is pending, so whenStable() would wait for it: render directly.
    const navigation = router.navigateByUrl('/slow');
    await wait(0);
    fixture.detectChanges();
    expect(bar()).toBeNull();

    await wait(PROGRESS_DELAY_MS + 50);
    fixture.detectChanges();
    expect(bar()?.getAttribute('aria-label')).toBe('Loading page');

    release.next(true);
    release.complete();
    await navigation;
    await fixture.whenStable();
    expect(bar()).toBeNull();
  });
});
