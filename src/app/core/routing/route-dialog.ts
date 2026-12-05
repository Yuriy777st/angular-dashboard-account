import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/portal';
import { DestroyRef, DOCUMENT, inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { filter, fromEvent, takeUntil } from 'rxjs';

/**
 * Dialog content that may hold unsaved changes. Before the dialog closes (Escape, a click
 * on the backdrop, leaving its route) it is asked first, and may ask the user.
 */
export interface ClosableDialog {
  /** Whether it holds changes that closing would lose. */
  hasChanges(): boolean;
  /** Resolves `true` when the dialog may close now. */
  canClose(): Promise<boolean>;
}

const isClosable = (content: unknown): content is ClosableDialog =>
  typeof (content as Partial<ClosableDialog> | null)?.canClose === 'function';

/** The dialog opened by a route, as `routeDialog()` tracks it. */
export interface RouteDialog {
  /** Whether a dialog opened by this host is still open. */
  readonly isOpen: boolean;
  /**
   * Opens a CDK dialog (focus trap, focus restore). Escape and the backdrop close it once
   * its content agrees (`ClosableDialog`). `onClose` runs when it closes, with its result,
   * typically to navigate away from the dialog route.
   */
  open<R, D, C>(
    component: ComponentType<C>,
    config: DialogConfig<D, DialogRef<R, C>>,
    onClose: (result: R | undefined) => void,
  ): DialogRef<R, C>;
  /** Whether the route may be left: no dialog is open, or its content agrees to close. */
  canLeave(): Promise<boolean>;
}

/** A route host component of a dialog (see `routeDialog()`). */
export interface DialogRouteHost {
  canLeave(): Promise<boolean>;
}

/**
 * Asks the dialog of a dialog route before the route is left (Back button, a link), so
 * unsaved changes are not lost without a word.
 */
export const leaveDialogGuard: CanDeactivateFn<DialogRouteHost> = (host) => host.canLeave();

/**
 * Dialogs with a URL: a route host component opens a dialog, and the two stay in step.
 * Closing the dialog runs `onClose` (leave the route); leaving the route another way
 * (Back button, a link) closes the dialog without running it, once `leaveDialogGuard`
 * has let it go. Call in an injection context.
 */
export function routeDialog(): RouteDialog {
  const dialog = inject(Dialog);
  const window = inject(DOCUMENT).defaultView;
  let current: DialogRef<unknown, unknown> | null = null;
  let destroyed = false;

  inject(DestroyRef).onDestroy(() => {
    destroyed = true;
    current?.close();
  });

  const contentAgrees = (ref: DialogRef<unknown, unknown>): Promise<boolean> =>
    isClosable(ref.componentInstance) ? ref.componentInstance.canClose() : Promise.resolve(true);

  return {
    get isOpen() {
      return current !== null;
    },
    open(component, config, onClose) {
      const opened = dialog.open(component, {
        restoreFocus: true,
        panelClass: 'dialog-panel',
        backdropClass: 'dialog-backdrop',
        // Escape and the backdrop are handled below, so the content can object.
        disableClose: true,
        // The route decides: a Back navigation goes through `leaveDialogGuard`.
        closeOnNavigation: false,
        ...config,
      });
      current = opened as DialogRef<unknown, unknown>;

      const tryClose = async () => {
        if (await contentAgrees(opened as DialogRef<unknown, unknown>)) opened.close();
      };
      opened.keydownEvents
        .pipe(filter((event) => event.key === 'Escape' && !event.defaultPrevented))
        .subscribe((event) => {
          event.preventDefault();
          void tryClose();
        });
      // After the dialog's own backdrop handling, which moves focus back into it.
      opened.backdropClick.subscribe(() => setTimeout(() => void tryClose()));

      // Reloading or closing the tab cannot be stopped by the router: the browser asks.
      if (window) {
        fromEvent<BeforeUnloadEvent>(window, 'beforeunload')
          .pipe(takeUntil(opened.closed))
          .subscribe((event) => {
            const content = opened.componentInstance;
            if (isClosable(content) && content.hasChanges()) event.preventDefault();
          });
      }

      opened.closed.subscribe((result) => {
        current = null;
        if (!destroyed) onClose(result);
      });
      return opened;
    },
    canLeave() {
      return current ? contentAgrees(current) : Promise.resolve(true);
    },
  };
}
