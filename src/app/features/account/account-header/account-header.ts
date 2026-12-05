import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Account } from '../../../core/models/account.model';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';

/** Breadcrumbs, the account's identity (name, address, number, broker, underwriter) and alerts. */
@Component({
  selector: 'app-account-header',
  imports: [RouterLink, Avatar, Icon],
  templateUrl: './account-header.html',
  styleUrl: './account-header.scss',
})
export class AccountHeader {
  readonly account = input.required<Account>();
  /** A follow-up link of a "Needs attention" item was used. */
  readonly action = output<string>();
}
