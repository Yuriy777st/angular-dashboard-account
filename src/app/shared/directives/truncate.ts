import { Directive, ElementRef, inject } from '@angular/core';

/**
 * Cuts text that does not fit to one line with an ellipsis. When the text is cut, the
 * full text is shown as a tooltip (`title`) on hover or focus. It is only set when cut:
 * the text is still in the DOM, so screen readers read it once in full either way.
 *
 * ```html
 * <span appTruncate>{{ account.name }}</span>
 * ```
 */
@Directive({
  selector: '[appTruncate]',
  host: {
    class: 'truncate',
    '(mouseenter)': 'updateTitle()',
    '(focusin)': 'updateTitle()',
  },
})
export class Truncate {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected updateTitle(): void {
    const text = this.element.textContent?.trim() ?? '';
    if (this.element.scrollWidth > this.element.clientWidth && text) {
      this.element.title = text;
    } else {
      this.element.removeAttribute('title');
    }
  }
}
