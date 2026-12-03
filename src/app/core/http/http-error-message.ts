import { HttpErrorResponse } from '@angular/common/http';

function serverMessage(error: HttpErrorResponse): string | null {
  const body: unknown = error.error;
  if (typeof body === 'object' && body !== null && 'message' in body) {
    const { message } = body;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return null;
}

/** Maps an HTTP error to a short message that can be shown to the user. */
export function httpErrorMessage(error: HttpErrorResponse): string {
  switch (true) {
    case error.status === 0:
      return 'Cannot reach the server. Check your connection and try again.';
    case error.status === 401:
      return 'Your session has expired. Please sign in again.';
    case error.status === 403:
      return 'You do not have permission to do that.';
    case error.status === 404:
      return 'The requested data was not found.';
    case error.status === 400 || error.status === 409 || error.status === 422:
      return serverMessage(error) ?? 'Some of the data is not valid. Please check and try again.';
    case error.status >= 500:
      return 'Something went wrong on our side. Please try again.';
    default:
      return serverMessage(error) ?? 'The request failed. Please try again.';
  }
}
