import { afterNextRender, Component, inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { Account } from '../../../core/models/account.model';
import { closeModal } from '../../../core/routing/modal-outlet';
import { DialogRouteHost, routeDialog } from '../../../core/routing/route-dialog';
import { AccountForm } from '../account-form/account-form';

/**
 * Route host of the add account dialog in the app's modal outlet
 * (`/dashboard(modal:new-account)`), so "+ New" opens it over any page, which stays as it
 * is underneath, and the dialog can be deep-linked. Cancelling closes the outlet; a
 * created account opens on its page.
 */
@Component({
  selector: 'app-account-form-dialog',
  template: '',
})
export class AccountFormDialog implements DialogRouteHost {
  private readonly dialog = routeDialog();
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);

  canLeave(): Promise<boolean> {
    return this.dialog.canLeave();
  }

  constructor() {
    afterNextRender(() =>
      this.dialog.open<Account, null, AccountForm>(
        AccountForm,
        {
          injector: this.injector,
          ariaLabelledBy: 'account-dialog-title',
          // The first field, not the Close button in the header.
          autoFocus: '#account-name',
        },
        (account) => {
          if (!account) {
            void closeModal(this.router);
            return;
          }
          // A plain `/accounts/:id` would keep the modal outlet open. Replacing the
          // dialog's history entry: Back from the new account returns to the page, not to
          // an empty form.
          void this.router.navigateByUrl(`/accounts/${account.id}`, { replaceUrl: true });
        },
      ),
    );
  }
}
