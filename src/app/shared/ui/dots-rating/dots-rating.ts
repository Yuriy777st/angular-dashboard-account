import { Component, booleanAttribute, computed, input } from '@angular/core';
import { winnabilityLevel } from '../../../core/domain/winnability';

const DOTS = [1, 2, 3, 4] as const;

/**
 * Winnability as four dots plus its word ("●●●● Very Strong"). The word is the accessible
 * text; when it is not shown (`showLabel` false) it is kept for screen readers only.
 */
@Component({
  selector: 'app-dots-rating',
  template: `
    <span class="dots" aria-hidden="true">
      @for (dot of dots; track dot) {
        <span class="dot" [class.dot--on]="dot <= rating().level"></span>
      }
    </span>
    <span [class.visually-hidden]="!showLabel()">{{ rating().label }}</span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      color: var(--color-link);
      white-space: nowrap;
    }
    :host(.outlined) {
      padding: 2px var(--space-3);
      border: 1px solid var(--color-accent);
      border-radius: var(--radius-pill);
    }
    .dots {
      display: inline-flex;
      gap: 4px;
    }
    .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--color-track);
    }
    .dot--on {
      background: var(--color-accent);
    }
  `,
  host: { '[class.outlined]': 'outlined()' },
})
export class DotsRating {
  /** Winnability score, 0–100. */
  readonly score = input.required<number>();
  readonly showLabel = input(true, { transform: booleanAttribute });
  readonly outlined = input(false, { transform: booleanAttribute });

  protected readonly dots = DOTS;
  protected readonly rating = computed(() => winnabilityLevel(this.score()));
}
