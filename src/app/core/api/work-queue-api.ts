import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { WorkQueueItem } from '../models/work-queue.model';
import { API_BASE_URL } from './api-base-url';

@Service()
export class WorkQueueApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/workQueue`;

  /**
   * All work items, newest first. Shared by the header (open task count) and the Dashboard,
   * so it is requested once and replayed. Tabs and their counters are derived on the client.
   */
  readonly items$: Observable<WorkQueueItem[]> = this.http
    .get<WorkQueueItem[]>(this.baseUrl, {
      params: new HttpParams().set('_sort', 'createdAt').set('_order', 'desc'),
    })
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));
}
