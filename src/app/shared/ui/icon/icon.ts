import { Component, computed, input } from '@angular/core';

export type IconName =
  | 'home'
  | 'database'
  | 'users'
  | 'file-text'
  | 'building'
  | 'target'
  | 'key'
  | 'search'
  | 'arrow-left'
  | 'arrow-right'
  | 'check'
  | 'more-vertical'
  | 'more-circle'
  | 'construction'
  | 'alert'
  | 'inbox'
  | 'circle-check'
  | 'circle-arrow-up'
  | 'circle-arrow-down'
  | 'ship'
  | 'shield-check'
  | 'shield-user'
  | 'umbrella'
  | 'car'
  | 'lock'
  | 'briefcase'
  | 'leaf'
  | 'heart-pulse'
  | 'package'
  | 'scale';

/**
 * Decorative stroke icon from `public/icons/sprite.svg`. It is hidden from assistive tech,
 * so the surrounding control must carry the accessible name.
 */
@Component({
  selector: 'app-icon',
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <use [attr.href]="href()" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(20);

  protected readonly href = computed(() => `icons/sprite.svg#${this.name()}`);
}
