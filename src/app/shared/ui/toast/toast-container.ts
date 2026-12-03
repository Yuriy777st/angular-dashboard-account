import { Component, inject } from '@angular/core';
import { Toaster } from '../../../core/notifications/toaster';

/** Renders app-wide toasts. Errors are announced immediately (role="alert"), others politely. */
@Component({
  selector: 'app-toast-container',
  template: `
    <section class="toasts" aria-label="Notifications">
      @for (toast of toaster.toasts(); track toast.id) {
        <div
          class="toast"
          [class]="'toast--' + toast.kind"
          [attr.role]="toast.kind === 'error' ? 'alert' : 'status'"
        >
          <p class="toast__message">{{ toast.message }}</p>
          <button
            type="button"
            class="toast__close"
            aria-label="Dismiss notification"
            (click)="toaster.dismiss(toast.id)"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
      }
    </section>
  `,
  styleUrl: './toast-container.scss',
})
export class ToastContainer {
  protected readonly toaster = inject(Toaster);
}
