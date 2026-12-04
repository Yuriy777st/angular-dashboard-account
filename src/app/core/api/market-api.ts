import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { NewsItem, PortfolioGoals } from '../models/market.model';
import { API_BASE_URL } from './api-base-url';

/**
 * Reference data that rarely changes. Each stream is requested once and replayed to later
 * subscribers (`shareReplay`); a failed request is retried on the next subscription.
 */
@Service()
export class MarketApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_BASE_URL);

  readonly news$: Observable<NewsItem[]> = this.http
    .get<NewsItem[]>(`${this.apiUrl}/news`, {
      params: new HttpParams().set('_sort', 'publishedAt').set('_order', 'desc'),
    })
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  readonly portfolioGoals$: Observable<PortfolioGoals> = this.http
    .get<PortfolioGoals>(`${this.apiUrl}/portfolioGoals`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));
}
