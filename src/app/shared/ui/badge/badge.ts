import { Component, input } from '@angular/core';
import { Tone } from '../tone';

export type BadgeVariant = 'solid' | 'soft' | 'outline';

/**
 * Compact pill around short text: loss ratio ("32%", solid), appetite ("HIGH", soft),
 * triage score ("180", outline). The text itself must carry the meaning.
 */
@Component({
  selector: 'app-badge',
  template: '<ng-content />',
  styleUrl: './badge.scss',
  host: {
    '[class]': '"badge badge--" + variant() + " tone-" + tone()',
  },
})
export class Badge {
  readonly tone = input<Tone>('accent');
  readonly variant = input<BadgeVariant>('soft');
}
