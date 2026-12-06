import {
  afterNextRender,
  Component,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';

/**
 * Asks inside a form dialog whether to throw away unsaved changes, instead of closing it
 * at once. `ask()` shows the question, moves focus to "Keep editing" and resolves with the
 * choice: `true` to discard (the caller closes the dialog), `false` to keep editing (focus
 * goes back to where it was). Asking again while it is shown returns the same answer.
 */
@Component({
  selector: 'app-discard-confirm',
  template: `
    @if (asking()) {
      <div class="discard">
        <p class="discard__text" role="alert">Discard your changes?</p>
        <div class="discard__actions">
          <button #keep type="button" class="button button--ghost" (click)="choose(false)">
            Keep editing
          </button>
          <button type="button" class="button button--danger" (click)="choose(true)">
            Discard
          </button>
        </div>
      </div>
    }
  `,
  styles: `
    .discard {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      margin-top: var(--space-4);
      padding: var(--space-3) var(--space-4);
      border: 1px solid var(--color-warning);
      border-radius: var(--radius-md);
      background: var(--color-surface-3);
    }
    .discard__text {
      margin: 0;
      color: var(--color-text-strong);
      font-weight: 500;
    }
    .discard__actions {
      display: flex;
      gap: var(--space-2);
    }
  `,
})
export class DiscardConfirm {
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly keepButton = viewChild<ElementRef<HTMLButtonElement>>('keep');

  protected readonly asking = signal(false);
  private answer: Promise<boolean> | null = null;
  private resolve: ((discard: boolean) => void) | null = null;
  private returnFocus: HTMLElement | null = null;

  ask(): Promise<boolean> {
    if (this.answer) return this.answer;
    const active = this.document.activeElement;
    this.returnFocus = active instanceof HTMLElement ? active : null;
    this.answer = new Promise((resolve) => (this.resolve = resolve));
    this.asking.set(true);
    afterNextRender(() => this.keepButton()?.nativeElement.focus(), { injector: this.injector });
    return this.answer;
  }

  protected choose(discard: boolean): void {
    this.asking.set(false);
    this.resolve?.(discard);
    this.answer = null;
    this.resolve = null;
    if (!discard) this.returnFocus?.focus();
    this.returnFocus = null;
  }
}
