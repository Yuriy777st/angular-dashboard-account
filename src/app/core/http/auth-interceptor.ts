import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '../api/api-base-url';
import { Session } from '../auth/session';

/** Adds the mock bearer token of the current role to every API request. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(inject(API_BASE_URL))) {
    return next(req);
  }
  const token = inject(Session).token();
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
