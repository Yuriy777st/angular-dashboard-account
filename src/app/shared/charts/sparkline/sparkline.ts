import { Component, computed, input, signal } from '@angular/core';

export interface TrendPoint {
  /** Axis label; points with an empty label get no tick. */
  label: string;
  value: number;
}

/** Height of the drawing in viewBox units; the width is always 100. */
const HEIGHT = 40;
/** Vertical padding, in the same units, so the line never touches the edges. */
const PAD = 4;

/**
 * Single-series line over time (winnability history). A 2px line with an end dot,
 * x labels under it, and a crosshair readout on hover or with the arrow keys.
 * Screen readers get the same data as a table.
 */
@Component({
  selector: 'app-sparkline',
  templateUrl: './sparkline.html',
  styleUrl: './sparkline.scss',
})
export class Sparkline {
  readonly points = input.required<readonly TrendPoint[]>();
  /** Accessible name and table caption, e.g. "Winnability history". */
  readonly label = input.required<string>();
  readonly unit = input('');

  protected readonly viewBox = `0 0 100 ${HEIGHT}`;
  /** Index of the point under the pointer or keyboard focus. */
  protected readonly active = signal<number | null>(null);

  /** Each point in percent of the plot box (x from the left, y from the top). */
  protected readonly coords = computed(() => {
    const points = this.points();
    const values = points.map((p) => p.value);
    const low = Math.min(...values);
    const high = Math.max(...values);
    const span = high - low || 1;
    const step = points.length > 1 ? 100 / (points.length - 1) : 0;
    return points.map((point, index) => ({
      ...point,
      x: points.length > 1 ? index * step : 50,
      y: PAD + (1 - (point.value - low) / span) * (HEIGHT - 2 * PAD),
    }));
  });

  protected readonly path = computed(() =>
    this.coords()
      .map((c, i) => `${i ? 'L' : 'M'}${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
      .join(' '),
  );

  protected readonly last = computed(() => this.coords().at(-1));
  protected readonly current = computed(() => {
    const index = this.active();
    return index === null ? undefined : this.coords()[index];
  });

  protected readonly summary = computed(() => {
    const points = this.points();
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) return `${this.label()}: no data`;
    return `${this.label()}: from ${first.value}${this.unit()} in ${first.label} to ${last.value}${this.unit()} in ${last.label}`;
  });

  protected toY(y: number): number {
    return (y / HEIGHT) * 100;
  }

  protected onPointerMove(event: PointerEvent): void {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (box.width === 0) return;
    const ratio = (event.clientX - box.left) / box.width;
    const count = this.points().length;
    this.active.set(Math.min(count - 1, Math.max(0, Math.round(ratio * (count - 1)))));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.points().length;
    if (!count) return;
    const index = this.active() ?? count - 1;
    const next =
      event.key === 'ArrowLeft'
        ? index - 1
        : event.key === 'ArrowRight'
          ? index + 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? count - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    this.active.set(Math.min(count - 1, Math.max(0, next)));
  }
}
