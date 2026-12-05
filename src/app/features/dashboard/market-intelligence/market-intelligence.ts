import { Component, computed, input, output } from '@angular/core';
import { NewsItem, NewsSeverity } from '../../../core/models/market.model';
import { dataOf, LoadState } from '../../../core/state/load-state';
import { Card } from '../../../shared/ui/card/card';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import { Tone } from '../../../shared/ui/tone';

/** How many of the newest items fit the card. */
const SHOWN = 3;

const SEVERITY: Record<NewsSeverity, { tone: Tone; label: string }> = {
  high: { tone: 'danger', label: 'High impact' },
  medium: { tone: 'warning', label: 'Medium impact' },
  info: { tone: 'info', label: 'Information' },
};

/** The newest market news; a colored dot (with hidden text) marks the impact. */
@Component({
  selector: 'app-market-intelligence',
  imports: [Card, Skeleton, StateMessage],
  template: `
    <app-card heading="Market intelligence">
      @switch (state().status) {
        @case ('loading') {
          <div class="loading" aria-busy="true">
            <span class="visually-hidden" role="status">Loading market news…</span>
            @for (row of placeholders; track row) {
              <app-skeleton height="40px" />
            }
          </div>
        }
        @case ('error') {
          <app-state-message
            kind="error"
            heading="News could not be loaded"
            (retry)="retry.emit()"
          />
        }
        @default {
          @if (items().length) {
            <ul class="news">
              @for (item of items(); track item.id) {
                <li class="news__item">
                  <span
                    class="news__dot"
                    [style.background]="'var(--tone-' + severity[item.severity].tone + ')'"
                    aria-hidden="true"
                  ></span>
                  <p>
                    <span class="visually-hidden">{{ severity[item.severity].label }}: </span>
                    {{ item.title }}
                  </p>
                </li>
              }
            </ul>
          } @else {
            <app-state-message heading="No market news" />
          }
        }
      }
    </app-card>
  `,
  styles: `
    app-card {
      height: 100%;
    }
    .news {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .news__item {
      display: flex;
      gap: var(--space-3);
      /* Mockup: items 58px apart. */
      padding: var(--space-2) 0;
      border-bottom: 1px solid var(--color-border);
      line-height: 1.35;
    }
    .news__dot {
      flex: none;
      width: 14px;
      height: 14px;
      margin-top: 3px;
      border-radius: 50%;
    }
    .loading {
      display: grid;
      gap: var(--space-3);
    }
  `,
})
export class MarketIntelligence {
  readonly state = input.required<LoadState<NewsItem[]>>();
  readonly retry = output();

  protected readonly severity = SEVERITY;
  protected readonly placeholders = [1, 2, 3];
  protected readonly items = computed(() => (dataOf(this.state()) ?? []).slice(0, SHOWN));
}
