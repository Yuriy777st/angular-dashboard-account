import { Directive, ElementRef, inject } from '@angular/core';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Up/Down arrow keys move focus between the body rows of a table, across `tbody` groups:
 * to the control in the same position in the previous or next row that has controls
 * (rows without any, such as group headers, are skipped). Tab works as usual.
 *
 * ```html
 * <table appRowArrowNav>…</table>
 * ```
 */
@Directive({
  selector: '[appRowArrowNav]',
  host: { '(keydown)': 'onKeydown($event)' },
})
export class RowArrowNav {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const rows = Array.from(this.host.nativeElement.querySelectorAll('tbody tr'))
      .map(focusables)
      .filter((controls) => controls.length > 0);
    const current = rows.findIndex((controls) => controls.includes(target));
    if (current < 0) return;

    const next = rows[current + (event.key === 'ArrowDown' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    const column = rows[current].indexOf(target);
    next[Math.min(column, next.length - 1)].focus();
  }
}

const focusables = (row: Element): HTMLElement[] =>
  Array.from(row.querySelectorAll<HTMLElement>(FOCUSABLE));
