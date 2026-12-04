import { Component, booleanAttribute, input } from '@angular/core';

/**
 * Shimmering placeholder block shown while data loads. Decorative: the loading container
 * announces itself (`aria-busy` or a status message), not every placeholder.
 */
@Component({
  selector: 'app-skeleton',
  template: '',
  styles: `
    :host {
      display: block;
      border-radius: var(--radius-sm);
      background: linear-gradient(
          90deg,
          transparent 0%,
          rgb(255 255 255 / 6%) 50%,
          transparent 100%
        )
        0 0 / 200% 100% var(--color-surface-3);
      animation: shimmer 1.4s ease-in-out infinite;
    }
    :host(.round) {
      border-radius: 50%;
    }
    @keyframes shimmer {
      from {
        background-position: 100% 0;
      }
      to {
        background-position: -100% 0;
      }
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[style.width]': 'width()',
    '[style.height]': 'height()',
    '[class.round]': 'round()',
  },
})
export class Skeleton {
  readonly width = input('100%');
  readonly height = input('16px');
  readonly round = input(false, { transform: booleanAttribute });
}
