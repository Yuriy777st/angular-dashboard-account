import { Component, booleanAttribute, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

export type StateKind = 'empty' | 'error';

/**
 * Empty or error state of a data block. Errors are announced (`role="alert"`) and offer
 * a retry button; empty states are polite (`role="status"`).
 */
@Component({
  selector: 'app-state-message',
  imports: [Icon],
  templateUrl: './state-message.html',
  styleUrl: './state-message.scss',
  host: {
    '[attr.role]': 'kind() === "error" ? "alert" : "status"',
    '[class]': '"state--" + kind()',
  },
})
export class StateMessage {
  readonly kind = input<StateKind>('empty');
  readonly heading = input.required<string>();
  readonly message = input('');
  /** Shows a retry button in the error state. */
  readonly retryable = input(true, { transform: booleanAttribute });

  readonly retry = output();
}
