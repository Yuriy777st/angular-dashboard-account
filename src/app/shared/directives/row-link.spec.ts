import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RowLink } from './row-link';

@Component({ template: '' })
class Target {}

@Component({
  imports: [RowLink],
  template: `
    <table>
      <tbody>
        <tr [appRowLink]="['/accounts', 103]">
          <td class="text">Maritime Logistics Corp</td>
          <td><button type="button">Actions</button></td>
        </tr>
      </tbody>
    </table>
  `,
})
class Host {}

describe('RowLink', () => {
  async function setup() {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'accounts/:id', component: Target }])],
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const settle = () => new Promise((resolve) => setTimeout(resolve));
    return { root, settle, router: TestBed.inject(Router) };
  }

  it('opens the route when any cell of the row is clicked', async () => {
    const { root, settle, router } = await setup();

    root.querySelector<HTMLElement>('.text')?.click();
    await settle();

    expect(router.url).toBe('/accounts/103');
  });

  it('leaves clicks on the controls of the row to them', async () => {
    const { root, settle, router } = await setup();

    root.querySelector('button')?.click();
    await settle();

    expect(router.url).toBe('/');
  });
});
