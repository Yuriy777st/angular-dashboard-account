import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { NewsItem } from '../models/market.model';
import { MarketApi } from './market-api';

describe('MarketApi', () => {
  let api: MarketApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(MarketApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests news once and replays it to later subscribers', async () => {
    const news = [{ id: 1, title: 'Rate hardening' }] as NewsItem[];

    const first = firstValueFrom(api.news$);
    http.expectOne((r) => r.url === '/api/news').flush(news);
    expect(await first).toEqual(news);

    // A later subscriber gets the cached value without a new request.
    expect(await firstValueFrom(api.news$)).toEqual(news);
    http.expectNone((r) => r.url === '/api/news');
  });

  it('requests again after a failure instead of caching the error', async () => {
    const failed = firstValueFrom(api.portfolioGoals$);
    http
      .expectOne('/api/portfolioGoals')
      .flush({ message: 'down' }, { status: 503, statusText: 'Service Unavailable' });
    await expect(failed).rejects.toBeTruthy();

    const retried = firstValueFrom(api.portfolioGoals$);
    http.expectOne('/api/portfolioGoals').flush({});
    expect(await retried).toEqual({});
  });
});
