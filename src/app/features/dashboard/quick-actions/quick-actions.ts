import { Component, input, output } from '@angular/core';
import { Card } from '../../../shared/ui/card/card';

const ACTIONS: readonly string[] = [
  'New Submission',
  'Quote Builder',
  'Risk Models',
  'Documents Upload',
];

/**
 * Shortcuts to other workflows. They change data, so a read-only (viewer) role sees them
 * disabled; `aria-disabled` keeps them focusable, so the reason can still be read. The
 * reason is not shown on the card: screen readers get it as the description, and the
 * mouse as a tooltip.
 */
@Component({
  selector: 'app-quick-actions',
  imports: [Card],
  template: `
    <app-card heading="Quick actions">
      <ul class="actions">
        @for (action of actions; track action) {
          <li>
            <button
              type="button"
              class="action"
              [attr.aria-disabled]="canEdit() ? null : 'true'"
              [attr.aria-describedby]="canEdit() ? null : hintId"
              [attr.title]="canEdit() ? null : 'Read-only role'"
              (click)="canEdit() && run.emit(action)"
            >
              {{ action }}
            </button>
          </li>
        }
      </ul>
      @if (!canEdit()) {
        <p class="visually-hidden" [id]="hintId">Read-only role: actions are disabled.</p>
      }
    </app-card>
  `,
  styles: `
    .actions {
      display: grid;
      /* Mockup: the buttons stand 5px apart. */
      gap: var(--space-1);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .action {
      width: 100%;
      min-height: 40px;
      padding: var(--space-2) var(--space-4);
      border: 0;
      border-radius: var(--radius-pill);
      background: var(--color-accent-fill);
      color: var(--color-on-accent);
      font-size: var(--font-size-md);
      font-weight: 500;
      cursor: pointer;

      &:hover {
        background: var(--color-accent-fill-hover);
      }

      &[aria-disabled='true'] {
        background: var(--color-surface-3);
        color: var(--color-text-muted);
        cursor: not-allowed;
      }
    }
  `,
})
export class QuickActions {
  readonly canEdit = input(true);
  readonly run = output<string>();

  protected readonly actions = ACTIONS;
  protected readonly hintId = 'quick-actions-hint';
}
