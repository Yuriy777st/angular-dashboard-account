import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { User } from '../models/user.model';
import { API_BASE_URL } from './api-base-url';

/** Current user and the user directory, cached for the app lifetime (`shareReplay`). */
@Service()
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_BASE_URL);

  readonly me$: Observable<User> = this.http
    .get<User>(`${this.apiUrl}/me`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  readonly users$: Observable<User[]> = this.http
    .get<User[]>(`${this.apiUrl}/users`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));
}
