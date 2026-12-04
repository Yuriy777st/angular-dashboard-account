import { Component, computed, input } from '@angular/core';

export interface BarListItem {
  label: string;
  value: number;
  /** Printed value; defaults to the number followed by `unit`. */
  display?: string;
  /** Bright label for the item the story is about ("Your score"). */
  emphasis?: boolean;
}

/**
 * A few horizontal bars, each labeled with its name and value
 * (exposure distribution, market position). The text carries the data, so the bars
 * are decorative and the list reads as plain text.
 */
@Component({
  selector: 'app-bar-list',
  templateUrl: './bar-list.html',
  styleUrl: './bar-list.scss',
})
export class BarList {
  readonly items = input.required<readonly BarListItem[]>();
  /** Scale end; 100 for shares. */
  readonly max = input(100);
  readonly unit = input('%');

  protected readonly focused = computed(() => this.items().some((item) => item.emphasis));

  protected readonly rows = computed(() => {
    const max = this.max();
    return this.items().map((item) => ({
      ...item,
      width: max > 0 ? Math.min(100, Math.max(0, (item.value / max) * 100)) : 0,
      text: item.display ?? `${item.value}${this.unit()}`,
    }));
  });
}
