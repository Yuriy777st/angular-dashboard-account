import { afterNextRender, Component, inject, Injector } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Account } from '../../../core/models/account.model';
import { routeDialog } from '../../../core/routing/route-dialog';
import { AccountForm } from '../account-form/account-form';

/**
 * Route host of the add account dialog (`/accounts/new`), so "+ New" on any page links to
 * it and the dialog can be deep-linked. A created account opens on its page; cancelling
 * returns to the page the user came from, or to the accounts list after a deep link.
 */
@Component({
  selector: 'app-account-form-dialog',
  template: '',
})
export class AccountFormDialog {
  private readonly dialog = routeDialog();
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  /** Where the user was before the navigation that opened this dialog (none after a deep link). */
  private readonly previousUrl =
    (this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation())?.previousNavigation
      ?.finalUrl ?? null;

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
          if (account) void this.router.navigate(['/accounts', account.id]);
          else if (this.previousUrl) void this.router.navigateByUrl(this.previousUrl);
          else void this.router.navigate(['.'], { relativeTo: this.route.parent });
        },
      ),
    );
  }
}
