import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import {
  ActivatedRouteSnapshot,
  PRIMARY_OUTLET,
  RouterStateSnapshot,
  TitleStrategy,
} from '@angular/router';

export const APP_NAME = 'Underwriting Workbench';

/**
 * Sets the document title to "<route title> · Underwriting Workbench". A dialog open in a
 * secondary outlet (e.g. "New account") names the tab while it is open.
 */
@Injectable()
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.outletTitle(snapshot.root) ?? this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} · ${APP_NAME}` : APP_NAME);
  }

  /** The deepest title of a route in a secondary outlet, if one is open. */
  private outletTitle(root: ActivatedRouteSnapshot): string | undefined {
    let title: string | undefined;
    let route = root.children.find((child) => child.outlet !== PRIMARY_OUTLET);
    while (route) {
      title = this.getResolvedTitleForRoute(route) ?? title;
      route = route.firstChild ?? undefined;
    }
    return title;
  }
}
