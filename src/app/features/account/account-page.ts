import { Component, input } from '@angular/core';

/** Account detail screen. Its blocks are added in the Account stage. */
@Component({
  selector: 'app-account-page',
  template: `<h1 class="visually-hidden">Account {{ id() }}</h1>`,
})
export class AccountPage {
  /** Bound from the `:id` route parameter. */
  readonly id = input.required<string>();
}
