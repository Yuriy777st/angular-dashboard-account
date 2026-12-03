import { HttpContext, HttpContextToken } from '@angular/common/http';

/** Set on requests whose errors the caller handles itself (no global toast). */
export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);

export const skipErrorToast = (): HttpContext => new HttpContext().set(SKIP_ERROR_TOAST, true);
