import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DashboardStore } from './dashboard-store';

@Component({ template: '', providers: [DashboardStore] })
class Host {
  readonly store = inject(DashboardStore);
}

describe('DashboardStore', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard', component: Host }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(url: string) {
    const harness = await RouterTestingHarness.create();
    const host = await harness.navigateByUrl(url, Host);
    return { harness, store: host.store };
  }

  it('names work item originators, with "Me" for the current user', async () => {
    const { store } = await open('/dashboard');

    http
      .expectOne((r) => r.url === '/api/workQueue')
      .flush([
        { id: 1, queue: 'assigned', originatorId: 2 },
        { id: 2, queue: 'referrals', originatorId: 1 },
      ]);
    http.expectOne('/api/users').flush([
      { id: 1, firstName: 'Arthur', lastName: 'Reed' },
      { id: 2, firstName: 'Sam', lastName: 'Masters' },
    ]);
    http.expectOne('/api/me').flush({ id: 1, firstName: 'Arthur', lastName: 'Reed' });

    const state = store.workQueueState();
    expect(state.status === 'ready' && state.data.map((row) => row.originator)).toEqual([
      'Sam Masters',
      'Me',
    ]);
  });
});
