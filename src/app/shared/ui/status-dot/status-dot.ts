import { Component, input } from '@angular/core';
import { Tone } from '../tone';

/** A colored dot followed by its text label, e.g. "● Active". The label carries the meaning. */
@Component({
  selector: 'app-status-dot',
  template: `<span class="dot" aria-hidden="true"></span>{{ label() }}`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      white-space: nowrap;
    }
    .dot {
      flex: none;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--dot-color);
    }
  `,
  host: { '[style.--dot-color]': '"var(--tone-" + tone() + ")"' },
})
export class StatusDot {
  readonly label = input.required<string>();
  readonly tone = input<Tone>('neutral');
}
