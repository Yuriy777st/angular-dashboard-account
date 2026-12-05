import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Component, DestroyRef, effect, inject, Injector, input, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Toaster } from '../../../core/notifications/toaster';
import { AccountStore } from '../account-store';
import { PolicyForm, PolicyFormData } from '../policy-form/policy-form';

/**
 * Route host of the add / edit policy dialog (`policies/new`, `policies/:policyId/edit`),
 * so the dialog has a URL. It opens a CDK dialog (focus trap, Escape, focus restore) once
 * the policy to edit is known, and goes back to the account when the dialog closes.
 */
@Component({
  selector: 'app-policy-form-dialog',
  template: '',
})
export class PolicyFormDialog {
  /** Bound from the `:policyId` route param; absent when adding. */
  readonly policyId = input<string>();

  private readonly dialog = inject(Dialog);
  private readonly injector = inject(Injector);
  private readonly store = inject(AccountStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toaster = inject(Toaster);
  private ref: DialogRef<boolean, PolicyForm> | null = null;
  private destroyed = false;

  constructor() {
    // Opens once: when adding at once, when editing as soon as the policies are loaded.
    effect(() => {
      if (this.ref) return;
      const id = this.policyId();
      const policies = this.store.policies();
      if (id === undefined) {
        untracked(() => this.open({ policy: null }));
        return;
      }
      if (policies.status === 'loading') return;
      const policy =
        policies.status === 'ready'
          ? policies.data.find((item) => item.id === Number(id))
          : undefined;
      untracked(() => {
        if (policy) {
          this.open({ policy });
        } else {
          this.toaster.error('This policy was not found.');
          this.back();
        }
      });
    });

    // Leaving the route another way (Back button) closes the dialog.
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.ref?.close();
    });
  }

  private open(data: PolicyFormData): void {
    this.ref = this.dialog.open<boolean, PolicyFormData, PolicyForm>(PolicyForm, {
      data,
      injector: this.injector,
      ariaLabelledBy: 'policy-dialog-title',
      // The first field, not the Close button in the header.
      autoFocus: '#policy-no',
      restoreFocus: true,
      panelClass: 'dialog-panel',
      backdropClass: 'dialog-backdrop',
    });
    this.ref.closed.subscribe(() => {
      this.ref = null;
      if (!this.destroyed) this.back();
    });
  }

  private back(): void {
    // The page route is the parent of this dialog route.
    void this.router.navigate(['.'], { relativeTo: this.route.parent });
  }
}
