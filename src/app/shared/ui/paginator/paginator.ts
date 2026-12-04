import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * Pagination bar: the shown range, a page size select and page buttons. Stateless: the
 * parent owns the page (e.g. in the URL) and reacts to `pageChange` / `pageSizeChange`.
 */
@Component({
  selector: 'app-paginator',
  imports: [Icon],
  templateUrl: './paginator.html',
  styleUrl: './paginator.scss',
})
export class Paginator {
  /** 1-based. */
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly pageSizes = input<readonly number[]>([]);
  /** Names the navigation landmark, e.g. "My accounts pages". */
  readonly label = input.required<string>();

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  private static nextId = 0;
  protected readonly sizeId = `page-size-${Paginator.nextId++}`;

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
  protected readonly pages = computed(() =>
    Array.from({ length: this.pageCount() }, (_, index) => index + 1),
  );
  protected readonly range = computed(() => {
    const first = (this.page() - 1) * this.pageSize() + 1;
    const last = Math.min(this.total(), this.page() * this.pageSize());
    return first > last ? `0 of ${this.total()}` : `${first}–${last} of ${this.total()}`;
  });

  protected goTo(page: number): void {
    if (page >= 1 && page <= this.pageCount() && page !== this.page()) {
      this.pageChange.emit(page);
    }
  }

  protected changeSize(value: string): void {
    this.pageSizeChange.emit(Number(value));
  }
}
