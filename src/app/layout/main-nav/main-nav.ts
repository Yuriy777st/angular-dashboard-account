import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../../shared/ui/icon/icon';
import { NAV_ITEMS } from './nav-items';

/**
 * Horizontal main navigation. When the pills do not fit (tablet), the list scrolls
 * horizontally and the back/forward buttons appear.
 */
@Component({
  selector: 'app-main-nav',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './main-nav.html',
  styleUrl: './main-nav.scss',
})
export class MainNav {
  protected readonly items = NAV_ITEMS;
  protected readonly canScrollBack = signal(false);
  protected readonly canScrollForward = signal(false);
  protected readonly overflowing = computed(() => this.canScrollBack() || this.canScrollForward());

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.updateScrollState();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.updateScrollState());
      observer.observe(this.list().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected updateScrollState(): void {
    const { scrollLeft, scrollWidth, clientWidth } = this.list().nativeElement;
    this.canScrollBack.set(scrollLeft > 1);
    this.canScrollForward.set(scrollLeft + clientWidth < scrollWidth - 1);
  }

  protected scroll(direction: -1 | 1): void {
    const list = this.list().nativeElement;
    list.scrollBy({ left: direction * list.clientWidth * 0.6, behavior: 'smooth' });
  }
}
