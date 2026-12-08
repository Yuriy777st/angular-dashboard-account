import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { WorkQueueItem } from '../../core/models/work-queue.model';
import { Header } from './header';

@Component({ template: '' })
class Blank {}

describe('Header', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'dashboard', component: Blank },
          { path: 'accounts', component: Blank },
          { path: 'accounts/:id', component: Blank },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const queueItem = (queue: WorkQueueItem['queue'], status: WorkQueueItem['status'] = 'New') =>
    ({ queue, status }) as WorkQueueItem;

  it('greets the user and counts the open tasks assigned to them', async () => {
    const fixture = TestBed.createComponent(Header);
    const host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    expect(host.querySelector('.header__greeting')?.textContent?.trim()).toBe('Welcome!');

    http.expectOne('/api/me').flush({ id: 1, firstName: 'Arthur', lastName: 'Reed', title: '' });
    http
      .expectOne((r) => r.url === '/api/workQueue')
      .flush([
        queueItem('assigned'),
        queueItem('referrals'),
        queueItem('assigned', 'Pending Review'),
        queueItem('assigned', 'Completed'),
      ]);
    await fixture.whenStable();

    expect(host.querySelector('.header__greeting')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Hi Arthur, welcome! You have 2 open tasks.',
    );
  });

  it('keeps a generic greeting when the user cannot be loaded', async () => {
    const fixture = TestBed.createComponent(Header);
    const host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();

    http.expectOne('/api/me').flush(null, { status: 500, statusText: 'Server Error' });
    http.expectOne((r) => r.url === '/api/workQueue').flush(null, { status: 500, statusText: '' });
    await fixture.whenStable();

    expect(host.querySelector('.header__greeting')?.textContent?.trim()).toBe('Welcome!');
  });

  it('searches accounts on the dashboard, keeping other filters and resetting the page', async () => {
    // Start on a filtered, paginated dashboard (real router, no mocks).
    await RouterTestingHarness.create('/dashboard?sort=premium&page=3');
    const fixture = TestBed.createComponent(Header);
    const host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne('/api/me').flush(null);
    http.expectOne((r) => r.url === '/api/workQueue').flush([]);

    const input = host.querySelector<HTMLInputElement>('input[type="search"]');
    if (!input) throw new Error('search input not found');
    input.value = '  maritime ';
    host.querySelector('form')?.dispatchEvent(new SubmitEvent('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/dashboard?sort=premium&search=maritime');
  });

  it('searches the Accounts list when it is open', async () => {
    await RouterTestingHarness.create('/accounts?status=Active&page=2');
    const fixture = TestBed.createComponent(Header);
    const host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne('/api/me').flush(null);
    http.expectOne((r) => r.url === '/api/workQueue').flush([]);

    const input = host.querySelector<HTMLInputElement>('input[type="search"]') as HTMLInputElement;
    input.value = 'freight';
    host.querySelector('form')?.dispatchEvent(new SubmitEvent('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/accounts?status=Active&search=freight');
  });

  it('does not repeat the table search: the box stays empty and clears after a search', async () => {
    await RouterTestingHarness.create('/dashboard?search=maritime');
    const fixture = TestBed.createComponent(Header);
    const host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne('/api/me').flush(null);
    http.expectOne((r) => r.url === '/api/workQueue').flush([]);
    const input = host.querySelector<HTMLInputElement>('input[type="search"]') as HTMLInputElement;

    expect(input.value).toBe('');

    input.value = 'acme';
    host.querySelector('form')?.dispatchEvent(new SubmitEvent('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/dashboard?search=acme');
    expect(input.value).toBe('');
  });

  it('does not carry query params from other pages into the dashboard search', async () => {
    await RouterTestingHarness.create('/accounts/103?tab=policies');
    const fixture = TestBed.createComponent(Header);
    const host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne('/api/me').flush(null);
    http.expectOne((r) => r.url === '/api/workQueue').flush([]);

    const input = host.querySelector<HTMLInputElement>('input[type="search"]');
    if (!input) throw new Error('search input not found');
    input.value = 'acme';
    host.querySelector('form')?.dispatchEvent(new SubmitEvent('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/dashboard?search=acme');
  });
});
