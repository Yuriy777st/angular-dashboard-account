import { Component, computed, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

export type LineTone = 'blue' | 'green' | 'purple' | 'yellow' | 'red' | 'teal';

interface LineStyle {
  icon: IconName;
  tone: LineTone;
}

/** Icon and color of each line of business; the first five follow the mockup. */
export const LINE_STYLES: Readonly<Record<string, LineStyle>> = {
  'Marine Cargo': { icon: 'ship', tone: 'blue' },
  'General Liability': { icon: 'shield-check', tone: 'green' },
  'Workers Comp': { icon: 'shield-user', tone: 'purple' },
  Property: { icon: 'building', tone: 'yellow' },
  Umbrella: { icon: 'umbrella', tone: 'red' },
  'Commercial Auto': { icon: 'car', tone: 'blue' },
  'Cyber Liability': { icon: 'lock', tone: 'teal' },
  'D&O Liability': { icon: 'scale', tone: 'purple' },
  'Environmental Liability': { icon: 'leaf', tone: 'green' },
  'Medical Malpractice': { icon: 'heart-pulse', tone: 'red' },
  'Product Liability': { icon: 'package', tone: 'yellow' },
  'Professional Liability': { icon: 'briefcase', tone: 'teal' },
};

const FALLBACK: LineStyle = { icon: 'file-text', tone: 'blue' };

export const lineStyle = (line: string): LineStyle => LINE_STYLES[line] ?? FALLBACK;

/**
 * Colored icon of a line of business: a plain stroke icon (policy cards) or a white icon on
 * a colored disc (policies table). Decorative: the line's name is always written next to it.
 */
@Component({
  selector: 'app-line-icon',
  imports: [Icon],
  template: `<app-icon [name]="style().icon" [size]="filled() ? size() - 8 : size()" />`,
  styles: `
    :host {
      --line-blue: #3b82f6;
      --line-green: #3bb979;
      --line-purple: #8b5cf6;
      --line-yellow: #fdd261;
      --line-red: #e05252;
      --line-teal: #2dd4bf;

      display: inline-grid;
      flex: none;
      place-items: center;
      color: var(--line-color);
    }

    :host(.filled) {
      width: var(--line-size);
      height: var(--line-size);
      border-radius: 50%;
      background: var(--line-color);
      color: #fff;
    }

    :host(.tone-blue) {
      --line-color: var(--line-blue);
    }
    :host(.tone-green) {
      --line-color: var(--line-green);
    }
    :host(.tone-purple) {
      --line-color: var(--line-purple);
    }
    :host(.tone-yellow) {
      --line-color: var(--line-yellow);
    }
    :host(.tone-red) {
      --line-color: var(--line-red);
    }
    :host(.tone-teal) {
      --line-color: var(--line-teal);
    }

    /* White does not show on the light discs. */
    :host(.filled.tone-yellow),
    :host(.filled.tone-teal) {
      color: var(--color-on-status);
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[class]': '"tone-" + style().tone',
    '[class.filled]': 'filled()',
    '[style.--line-size.px]': 'size()',
  },
})
export class LineIcon {
  readonly line = input.required<string>();
  /** White icon on a colored disc instead of a colored stroke icon. */
  readonly filled = input(false);
  readonly size = input(24);

  protected readonly style = computed(() => lineStyle(this.line()));
}
