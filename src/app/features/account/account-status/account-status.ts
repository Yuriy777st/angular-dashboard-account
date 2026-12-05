import { Component, computed, input, output } from '@angular/core';
import { Account, AccountStage } from '../../../core/models/account.model';
import { Icon } from '../../../shared/ui/icon/icon';
import { Stepper } from '../../../shared/ui/stepper/stepper';

export const ACCOUNT_STAGES: readonly AccountStage[] = [
  'Submitted',
  'Review',
  'Quote',
  'Bind',
  'Issue',
  'Renew',
];

/** Where the account is in the underwriting lifecycle, and its compliance checklist. */
@Component({
  selector: 'app-account-status',
  imports: [Stepper, Icon],
  templateUrl: './account-status.html',
  styleUrl: './account-status.scss',
})
export class AccountStatus {
  readonly account = input.required<Account>();
  readonly action = output<string>();

  protected readonly stages = ACCOUNT_STAGES;
  /** Stages before the current one are done. */
  protected readonly completed = computed(() => ACCOUNT_STAGES.indexOf(this.account().stage));
}
