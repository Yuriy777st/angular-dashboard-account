import { NavigationExtras, Router } from '@angular/router';

/**
 * Name of the app-level router outlet for dialogs that open over any page, e.g. the add
 * account dialog at `/dashboard(modal:new-account)`. The page in the primary outlet stays
 * as it is underneath: it is not rebuilt and does not load its data again.
 */
export const MODAL_OUTLET = 'modal';

/** Path of the add account dialog in the modal outlet. */
export const NEW_ACCOUNT_DIALOG = 'new-account';

/**
 * Opens a dialog route of the modal outlet over the current page. The page's query
 * params (its filters, sort and page) are kept, so its view does not change.
 */
export function openModal(router: Router, path: string): Promise<boolean> {
  return router.navigate([{ outlets: { [MODAL_OUTLET]: path } }], {
    queryParamsHandling: 'preserve',
  });
}

/** Closes the modal outlet, leaving the page underneath and its query params as they are. */
export function closeModal(router: Router, extras?: NavigationExtras): Promise<boolean> {
  return router.navigate([{ outlets: { [MODAL_OUTLET]: null } }], {
    queryParamsHandling: 'preserve',
    ...extras,
  });
}
