import { Clipboard } from '@angular/cdk/clipboard';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, DOCUMENT, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Toaster } from '../../../core/notifications/toaster';
import { Icon } from '../../../shared/ui/icon/icon';

/** The ⋮ button of a table row with actions for its account: open it, copy its link. */
@Component({
  selector: 'app-account-actions',
  imports: [CdkMenuTrigger, CdkMenu, CdkMenuItem, Icon],
  template: `
    <button
      type="button"
      class="trigger"
      [cdkMenuTriggerFor]="menu"
      [attr.aria-label]="'Actions for ' + accountName()"
    >
      <app-icon name="more-vertical" [size]="22" />
    </button>

    <ng-template #menu>
      <div class="menu" cdkMenu [attr.aria-label]="'Actions for ' + accountName()">
        <button type="button" class="menu__item" cdkMenuItem (cdkMenuItemTriggered)="open()">
          Open account
        </button>
        <button type="button" class="menu__item" cdkMenuItem (cdkMenuItemTriggered)="copyLink()">
          Copy account link
        </button>
      </div>
    </ng-template>
  `,
  styles: `
    .trigger {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--color-text);
      cursor: pointer;

      &:hover,
      &[aria-expanded='true'] {
        background: var(--color-surface-3);
      }
    }
  `,
})
export class AccountActions {
  readonly accountId = input.required<number>();
  readonly accountName = input.required<string>();

  private readonly router = inject(Router);
  private readonly clipboard = inject(Clipboard);
  private readonly toaster = inject(Toaster);
  private readonly document = inject(DOCUMENT);

  protected open(): void {
    void this.router.navigate(['/accounts', this.accountId()]);
  }

  protected copyLink(): void {
    const path = this.router.serializeUrl(
      this.router.createUrlTree(['/accounts', this.accountId()]),
    );
    const url = new URL(path.replace(/^\//, ''), this.document.baseURI).href;
    if (this.clipboard.copy(url)) {
      this.toaster.success(`Link to ${this.accountName()} copied.`);
    } else {
      this.toaster.error('Could not copy the link.');
    }
  }
}
