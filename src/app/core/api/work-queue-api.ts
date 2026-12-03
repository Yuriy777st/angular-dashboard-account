import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { WorkQueueItem } from '../models/work-queue';
import { API_BASE_URL } from './api-base-url';

@Service()
export class WorkQueueApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/workQueue`;

  /** All work items, newest first. Tabs and their counters are derived on the client. */
  list(): Observable<WorkQueueItem[]> {
    const params = new HttpParams().set('_sort', 'createdAt').set('_order', 'desc');
    return this.http.get<WorkQueueItem[]>(this.baseUrl, { params });
  }
}
