import { Component, input } from '@angular/core';
import { InitialsPipe } from '../../pipes/initials-pipe';

/**
 * Round initials badge. It is decorative: the person's name is always shown next to it,
 * so it is hidden from assistive technology.
 */
@Component({
  selector: 'app-avatar',
  imports: [InitialsPipe],
  template: '{{ name() | initials }}',
  styles: `
    :host {
      display: inline-grid;
      flex: none;
      place-items: center;
      width: var(--avatar-size);
      height: var(--avatar-size);
      border-radius: 50%;
      background: var(--color-accent-soft);
      color: var(--color-text-strong);
      font-size: calc(var(--avatar-size) * 0.4);
      font-weight: 500;
      line-height: 1;
      user-select: none;
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[style.--avatar-size.px]': 'size()',
  },
})
export class Avatar {
  readonly name = input.required<string>();
  readonly size = input(32);
}
