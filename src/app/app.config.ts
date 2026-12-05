import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withRouterConfig,
} from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/http/auth-interceptor';
import { errorInterceptor } from './core/http/error-interceptor';
import { PageTitleStrategy } from './core/routing/page-title-strategy';
import { provideScrollToTopOnPathChange } from './core/routing/scroll-to-top';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // A Back navigation that a guard cancels (unsaved changes kept) restores the
      // browser history position, so the next Back works as expected.
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),
    provideScrollToTopOnPathChange(),
    { provide: TitleStrategy, useClass: PageTitleStrategy },
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
  ],
};
