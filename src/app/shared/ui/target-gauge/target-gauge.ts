import { Component, computed, input } from '@angular/core';

export type GaugeTone = 'success' | 'warning' | 'danger';

export interface GaugeZone {
  /** Upper bound of the zone; zones are contiguous from `min`. */
  to: number;
  tone: GaugeTone;
}

/**
 * Value against a target on a scale split into good / watch / poor zones
 * (portfolio loss ratio, renewal retention). Exposed as one `meter`; its value text
 * says everything the picture shows.
 */
@Component({
  selector: 'app-target-gauge',
  templateUrl: './target-gauge.html',
  styleUrl: './target-gauge.scss',
  host: {
    role: 'meter',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuemin]': 'min()',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'value()',
    '[attr.aria-valuetext]': 'valueText()',
  },
})
export class TargetGauge {
  /** An 18×9 triangle pointing down, with rounded corners (mockup shape). */
  protected readonly markerPath =
    'M2 0h14c1.8 0 2.7 2.2 1.4 3.4L10.4 8.3a2 2 0 0 1-2.8 0L.6 3.4C-.7 2.2.2 0 2 0Z';

  readonly label = input.required<string>();
  readonly zones = input.required<readonly GaugeZone[]>();
  readonly min = input(0);
  readonly max = input(100);
  readonly value = input.required<number>();
  /** Printed on the bar, e.g. "48.2%". */
  readonly valueLabel = input.required<string>();
  /** Shown above the bar, e.g. "TG:55%"; the marker sits at `target`, or spans `targetTo`. */
  readonly targetLabel = input.required<string>();
  readonly target = input.required<number>();
  readonly targetTo = input<number>();
  /** Shown under the value marker, e.g. "-6.8% (GOOD)". */
  readonly caption = input('');
  readonly captionTone = input<GaugeTone>('success');
  /** Spoken summary, e.g. "48.2%, target 55%, 6.8 points better". */
  readonly valueText = input.required<string>();

  /** Position on the bar, %, clamped to the scale. */
  private position(value: number): number {
    const span = this.max() - this.min();
    if (span <= 0) return 0;
    return Math.min(100, Math.max(0, ((value - this.min()) / span) * 100));
  }

  protected readonly segments = computed(() => {
    let from = this.min();
    return this.zones().map((zone) => {
      const width = this.position(zone.to) - this.position(from);
      from = zone.to;
      return { tone: zone.tone, width };
    });
  });

  protected readonly valueAt = computed(() => this.position(this.value()));
  protected readonly targetAt = computed(() => {
    const to = this.targetTo();
    return to === undefined
      ? this.position(this.target())
      : (this.position(this.target()) + this.position(to)) / 2;
  });
}
