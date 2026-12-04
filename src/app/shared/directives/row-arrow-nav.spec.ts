import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RowArrowNav } from './row-arrow-nav';

@Component({
  imports: [RowArrowNav],
  template: `
    <table appRowArrowNav>
      <tbody>
        <tr>
          <td><a href="/a">A</a></td>
          <td><button>A menu</button></td>
        </tr>
      </tbody>
      <tbody>
        <tr>
          <th>Group header</th>
        </tr>
        <tr>
          <td><a href="/b">B</a></td>
          <td><button>B menu</button></td>
        </tr>
      </tbody>
    </table>
  `,
})
class Host {}

describe('RowArrowNav', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    const press = (key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      document.activeElement?.dispatchEvent(event);
      return event;
    };
    const byText = (text: string) =>
      Array.from(root.querySelectorAll<HTMLElement>('a, button')).find(
        (el) => el.textContent === text,
      ) as HTMLElement;
    return { root, press, byText };
  }

  it('moves to the same column of the next row with controls, across groups', async () => {
    const { press, byText } = await setup();
    byText('A menu').focus();

    const event = press('ArrowDown');

    expect(document.activeElement).toBe(byText('B menu'));
    expect(event.defaultPrevented).toBe(true);
  });

  it('moves up, and stays put at the first row', async () => {
    const { press, byText } = await setup();
    byText('B').focus();

    press('ArrowUp');
    expect(document.activeElement).toBe(byText('A'));

    expect(press('ArrowUp').defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(byText('A'));
  });
});
