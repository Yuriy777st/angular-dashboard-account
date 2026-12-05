import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/portal';
import { DestroyRef, inject } from '@angular/core';

/** The dialog opened by a route, as `routeDialog()` tracks it. */
export interface RouteDialog {
  /** Whether a dialog opened by this host is still open. */
  readonly isOpen: boolean;
  /**
   * Opens a CDK dialog (focus trap, Escape, focus restore). `onClose` runs when the user
   * closes it, with its result, typically to navigate away from the dialog route.
   */
  open<R, D, C>(
    component: ComponentType<C>,
    config: DialogConfig<D, DialogRef<R, C>>,
    onClose: (result: R | undefined) => void,
  ): DialogRef<R, C>;
}

/**
 * Dialogs with a URL: a route host component opens a dialog, and the two stay in step.
 * Closing the dialog runs `onClose` (leave the route); leaving the route another way
 * (Back button, a link) closes the dialog without running it. Call in an injection context.
 */
export function routeDialog(): RouteDialog {
  const dialog = inject(Dialog);
  /** Closes the dialog that is open, if any. */
  let closeOpen: (() => void) | null = null;
  let destroyed = false;

  inject(DestroyRef).onDestroy(() => {
    destroyed = true;
    closeOpen?.();
  });

  return {
    get isOpen() {
      return closeOpen !== null;
    },
    open(component, config, onClose) {
      const opened = dialog.open(component, {
        restoreFocus: true,
        panelClass: 'dialog-panel',
        backdropClass: 'dialog-backdrop',
        ...config,
      });
      closeOpen = () => opened.close();
      opened.closed.subscribe((result) => {
        closeOpen = null;
        if (!destroyed) onClose(result);
      });
      return opened;
    },
  };
}
