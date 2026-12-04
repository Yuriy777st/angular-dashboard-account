import { Directive, inject, input } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Makes a whole table row open a route on mouse click. Keyboard and screen reader users
 * use the ordinary link the row must also contain (in its first cell); clicks on links,
 * buttons and text selections are left alone.
 *
 * ```html
 * <tr [appRowLink]="['/accounts', account.id]">…<a [routerLink]="…">Name</a>…</tr>
 * ```
 */
@Directive({
  selector: 'tr[appRowLink]',
  host: {
    class: 'row--link',
    '(click)': 'open($event)',
  },
})
export class RowLink {
  readonly appRowLink = input.required<readonly unknown[]>();

  private readonly router = inject(Router);

  protected open(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && target.closest('a, button, input, select, label')) return;
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (globalThis.getSelection?.()?.toString()) return;
    void this.router.navigate(this.appRowLink());
  }
}
