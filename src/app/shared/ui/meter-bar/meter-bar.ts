import { Component, computed, input } from '@angular/core';

export type MeterTone = 'accent' | 'success' | 'warning';

/**
 * Horizontal meter: a filled share of a track, e.g. new business $8.1M of a $12M target.
 * Exposes `role="meter"` with its value text. An optional `fillLabel` is printed at the
 * end of the fill.
 */
@Component({
  selector: 'app-meter-bar',
  templateUrl: './meter-bar.html',
  styleUrl: './meter-bar.scss',
  host: {
    role: 'meter',
    'aria-valuemin': '0',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'value()',
    '[attr.aria-valuetext]': 'valueText() || null',
    '[attr.aria-label]': 'label()',
    '[class]': '"tone-" + tone()',
  },
})
export class MeterBar {
  readonly value = input.required<number>();
  readonly max = input(100);
  /** Accessible name, e.g. "New business target". */
  readonly label = input.required<string>();
  /** Spoken value, e.g. "$8.1M of $12M, 67%". */
  readonly valueText = input('');
  readonly fillLabel = input('');
  readonly tone = input<MeterTone>('accent');

  /** Filled share, %, clamped to 0–100. */
  protected readonly percent = computed(() => {
    const max = this.max();
    if (max <= 0) return 0;
    return Math.min(100, Math.max(0, (this.value() / max) * 100));
  });
}
