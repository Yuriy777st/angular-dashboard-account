import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { WorkQueueItem } from '../models/work-queue.model';
import { WorkQueueApi } from './work-queue-api';

describe('WorkQueueApi', () => {
  let api: WorkQueueApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(WorkQueueApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads work items newest first', async () => {
    const result = firstValueFrom(api.items$);

    const req = http.expectOne((r) => r.url === '/api/workQueue');
    expect(req.request.params.get('_sort')).toBe('createdAt');
    expect(req.request.params.get('_order')).toBe('desc');
    const items = [{ id: 1 }, { id: 2 }] as WorkQueueItem[];
    req.flush(items);

    expect(await result).toEqual(items);
  });

  it('requests the items once and replays them to later subscribers', async () => {
    const first = firstValueFrom(api.items$);
    http.expectOne((r) => r.url === '/api/workQueue').flush([{ id: 1 }]);
    await first;

    // http.verify() in afterEach fails if a second request was made.
    expect(await firstValueFrom(api.items$)).toEqual([{ id: 1 }]);
  });
});
