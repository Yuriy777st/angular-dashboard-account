import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Toaster } from '../notifications/toaster';
import { SKIP_ERROR_TOAST } from './http-context';
import { httpErrorMessage } from './http-error-message';

/**
 * Centralized HTTP error handling: shows a user-friendly toast and re-throws,
 * so callers can still react (e.g. roll back an optimistic update or show an error state).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toaster = inject(Toaster);
  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !req.context.get(SKIP_ERROR_TOAST)) {
        toaster.error(httpErrorMessage(error));
      }
      return throwError(() => error);
    }),
  );
};
