import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { catchError, filter, map, of } from 'rxjs';
import { UsersApi } from '../../core/api/users-api';
import { WorkQueueApi } from '../../core/api/work-queue-api';
import { Icon } from '../../shared/ui/icon/icon';
import { UserMenu } from '../user-menu/user-menu';

/** App header: greeting with the open task count, account search and the user menu. */
@Component({
  selector: 'app-header',
  imports: [Icon, UserMenu],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private readonly router = inject(Router);

  /** The current URL. The header lives outside the router outlet, so it reads the router. */
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.parseUrl(this.router.url)),
    ),
    { initialValue: this.router.parseUrl(this.router.url) },
  );

  /** Mirrors `?search=`, so a restored or cleared filter shows up in the search box. */
  protected readonly searchValue = computed(() => this.url().queryParamMap.get('search') ?? '');

  private readonly onDashboard = computed(
    () => this.url().root.children['primary']?.segments[0]?.path === 'dashboard',
  );

  // Errors are already reported by the error interceptor; the header just degrades.
  protected readonly user = toSignal(inject(UsersApi).me$.pipe(catchError(() => of(undefined))));
  protected readonly openTasks = toSignal(
    inject(WorkQueueApi).items$.pipe(
      map((items) => items.filter((item) => item.queue === 'assigned').length),
      catchError(() => of(undefined)),
    ),
  );

  protected readonly greeting = computed(() => {
    const name = this.user()?.firstName;
    return name ? `Hi ${name}, welcome!` : 'Welcome!';
  });

  protected search(event: SubmitEvent, query: string): void {
    event.preventDefault();
    const search = query.trim() || null;
    // Keep the dashboard's other filters, but never carry another page's params over.
    void this.router.navigate(
      ['/dashboard'],
      this.onDashboard()
        ? { queryParams: { search, page: null }, queryParamsHandling: 'merge' }
        : { queryParams: { search } },
    );
  }
}
