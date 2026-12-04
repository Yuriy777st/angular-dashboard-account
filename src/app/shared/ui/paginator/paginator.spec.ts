import { TestBed } from '@angular/core/testing';
import { Paginator } from './paginator';

describe('Paginator', () => {
  async function setup(page: number, total: number) {
    const fixture = TestBed.createComponent(Paginator);
    fixture.componentRef.setInput('label', 'My accounts pages');
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('total', total);
    fixture.componentRef.setInput('pageSizes', [5, 10, 20]);
    const pages: number[] = [];
    const sizes: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => pages.push(p));
    fixture.componentInstance.pageSizeChange.subscribe((s) => sizes.push(s));
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      root.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
    return { root, button, pages, sizes };
  }

  it('shows the range and marks the current page', async () => {
    const { root, button } = await setup(2, 24);

    expect(root.querySelector('.range')?.textContent?.trim()).toBe('11–20 of 24');
    expect(root.querySelector('nav')?.getAttribute('aria-label')).toBe('My accounts pages');
    expect(button('Page 2')?.getAttribute('aria-current')).toBe('page');
    expect(button('Page 3')).not.toBeNull();
    expect(button('Page 4')).toBeNull();
  });

  it('asks for another page or page size, and stops at the ends', async () => {
    const { root, button, pages, sizes } = await setup(3, 24);

    button('Previous page')?.click();
    button('Page 1')?.click();
    expect(button('Next page')?.disabled).toBe(true);

    const select = root.querySelector('select') as HTMLSelectElement;
    select.value = '20';
    select.dispatchEvent(new Event('change'));

    expect(pages).toEqual([2, 1]);
    expect(sizes).toEqual([20]);
  });
});
