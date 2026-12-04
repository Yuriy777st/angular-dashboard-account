import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Account, AccountQuery } from '../models/account.model';
import { Message } from '../models/message.model';
import { Page } from '../models/page.model';
import { Winnability } from '../models/winnability.model';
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
}
