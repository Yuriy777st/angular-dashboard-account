import { HttpClient, HttpParams, HttpResourceRequest } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable, shareReplay } from 'rxjs';
import { Account, AccountDraft, AccountOptions, AccountQuery } from '../models/account.model';
import { Message, MessageReply } from '../models/message.model';
import { Page } from '../models/page.model';
import { Recommendation, Winnability } from '../models/winnability.model';
import { skipErrorToast } from '../http/http-context';
import { API_BASE_URL } from './api-base-url';

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Service()
export class AccountsApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_BASE_URL);
  private readonly baseUrl = `${this.apiUrl}/accounts`;

  /** Server-side search, filtering, sorting and pagination (json-server query params). */
  list(query: AccountQuery): Observable<Page<Account>> {
    let params = new HttpParams().set('_page', query.page).set('_limit', query.pageSize);
    if (query.search?.trim()) {
      // json-server `_like` is a case-insensitive regular expression.
      params = params.set('name_like', escapeRegExp(query.search.trim()));
    }
    if (query.sort) {
      params = params.set('_sort', query.sort).set('_order', query.order ?? 'asc');
    }
    if (query.status) params = params.set('status', query.status);
    if (query.appetite) params = params.set('appetite', query.appetite);
    if (query.line) params = params.set('line', query.line);

    return this.http.get<Account[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((response) => {
        const items = response.body ?? [];
        const total = Number(response.headers.get('X-Total-Count') ?? items.length);
        return { items, total };
      }),
    );
  }

  /** All accounts of a segment, for client-side market comparisons. */
  bySegment(segment: string): Observable<Account[]> {
    return this.http.get<Account[]>(this.baseUrl, {
      params: new HttpParams().set('segment', segment),
    });
  }

  /** Choices for a new account (segments, lines, brokers, underwriters), cached. */
  readonly options$: Observable<AccountOptions> = this.http
    .get<AccountOptions>(`${this.apiUrl}/account-options`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  /**
   * Request that checks a new account name is free (`{ unique: boolean }`), for a Signal
   * Forms `validateHttp` rule. A failed check is not reported globally: saving checks again.
   */
  uniqueNameRequest(name: string): HttpResourceRequest {
    return {
      url: `${this.baseUrl}/check-unique`,
      params: { name },
      context: skipErrorToast(),
    };
  }

  /** Creates an account. The caller shows the outcome, so no global error toast. */
  create(draft: AccountDraft): Observable<Account> {
    return this.http.post<Account>(this.baseUrl, draft, { context: skipErrorToast() });
  }

  get(id: number): Observable<Account> {
    return this.http.get<Account>(`${this.baseUrl}/${id}`);
  }

  messages(accountId: number): Observable<Message[]> {
    const params = new HttpParams().set('_sort', 'sentAt').set('_order', 'desc');
    return this.http.get<Message[]>(`${this.baseUrl}/${accountId}/messages`, { params });
  }

  winnability(accountId: number): Observable<Winnability> {
    return this.http.get<Winnability>(`${this.apiUrl}/winnability/${accountId}`);
  }

  /**
   * Marks one recommendation of an account applied or not. The caller updates the screen
   * optimistically and reports a failure itself, so no global toast.
   */
  setRecommendationApplied(
    accountId: number,
    id: Recommendation['id'],
    applied: boolean,
  ): Observable<Recommendation> {
    return this.http.patch<Recommendation>(
      `${this.apiUrl}/winnability/${accountId}/recommendations/${id}`,
      { applied },
      { context: skipErrorToast() },
    );
  }

  /** Adds a reply to a message and marks the message as responded. */
  reply(message: Message, reply: MessageReply): Observable<Message> {
    return this.http.patch<Message>(
      `${this.apiUrl}/messages/${message.id}`,
      { replies: [...message.replies, reply], tag: 'Responded' },
      { context: skipErrorToast() },
    );
  }
}
