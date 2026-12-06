import { Directive, DOCUMENT, ElementRef, inject } from '@angular/core';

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
  private readonly document = inject(DOCUMENT);

  protected updateTitle(): void {
    const text = this.element.textContent?.trim() ?? '';
    if (text && this.isCut()) {
      this.element.title = text;
    } else {
      this.element.removeAttribute('title');
    }
  }

  private isCut(): boolean {
    if (this.element.scrollWidth > this.element.clientWidth) return true;
    // Both are whole pixels: text a fraction of a pixel too wide already gets the ellipsis,
    // yet measures the same. Compare the exact widths of the text and the box.
    const range = this.document.createRange();
    range.selectNodeContents(this.element);
    // Optional: environments without layout (jsdom) do not measure ranges.
    const textWidth = range.getBoundingClientRect?.().width ?? 0;
    return textWidth > this.element.getBoundingClientRect().width + 0.01;
  }
}
