import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { skipErrorToast } from '../http/http-context';
import { Policy, PolicyDraft } from '../models/policy.model';
import { API_BASE_URL } from './api-base-url';

@Service()
export class PoliciesApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_BASE_URL);
  private readonly baseUrl = `${this.apiUrl}/policies`;

  byAccount(accountId: number): Observable<Policy[]> {
    return this.http.get<Policy[]>(`${this.apiUrl}/accounts/${accountId}/policies`);
  }

  /** Creates a policy. Failures are reported by the caller, which also rolls back. */
  create(draft: PolicyDraft): Observable<Policy> {
    return this.http.post<Policy>(this.baseUrl, draft, { context: skipErrorToast() });
  }

  /** Saves changed fields of a policy. Failures are reported by the caller. */
  update(id: number, changes: Partial<PolicyDraft>): Observable<Policy> {
    return this.http.patch<Policy>(`${this.baseUrl}/${id}`, changes, {
      context: skipErrorToast(),
    });
  }

  /**
   * Whether no other policy uses `policyNo`. `excludeId` skips the policy being edited.
   * Errors are left to the async validator, so they do not raise a global toast.
   */
  isPolicyNoUnique(policyNo: string, excludeId?: number): Observable<boolean> {
    let params = new HttpParams().set('policyNo', policyNo);
    if (excludeId !== undefined) params = params.set('excludeId', excludeId);
    return this.http
      .get<{ unique: boolean }>(`${this.baseUrl}/check-unique`, {
        params,
        context: skipErrorToast(),
      })
      .pipe(map((response) => response.unique));
  }
}
