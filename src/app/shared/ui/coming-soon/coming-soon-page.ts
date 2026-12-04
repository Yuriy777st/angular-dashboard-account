import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../icon/icon';

/** Placeholder for navigation sections that are out of scope of the assignment. */
@Component({
  selector: 'app-coming-soon-page',
  imports: [RouterLink, Icon],
  template: `
    <section class="coming-soon">
      <app-icon name="construction" [size]="40" />
      <h1 class="coming-soon__title">{{ heading() }}</h1>
      <p class="coming-soon__text">This section is not part of the demo yet.</p>
      <a class="coming-soon__link" routerLink="/dashboard">Back to Dashboard</a>
    </section>
  `,
  styles: `
    .coming-soon {
      display: grid;
      justify-items: center;
      gap: var(--space-3);
      padding: 96px var(--space-6);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-surface);
      text-align: center;
    }

    app-icon {
      color: var(--color-link);
    }

    .coming-soon__title {
      font-size: var(--font-size-xl);
      font-weight: 500;
    }

    .coming-soon__text {
      color: var(--color-text-muted);
    }
  `,
})
export class ComingSoonPage {
  /** Bound from the route `data.heading`. */
  readonly heading = input('Coming soon');
}
