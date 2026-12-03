import { InjectionToken } from '@angular/core';

/**
 * Base URL of the mock REST API. The dev server proxies `/api` to json-server
 * (proxy.conf.json) and Vercel routes it to the serverless function, so the app
 * always talks to the same origin.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api',
});
