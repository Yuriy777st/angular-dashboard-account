import { NgTemplateOutlet } from '@angular/common';
import { Component, TemplateRef, contentChild, input, model } from '@angular/core';
import { Tab, TabContent, TabList, TabPanel, Tabs } from '@angular/aria/tabs';

export interface PillTab {
  value: string;
  label: string;
  /** Shown after the label, e.g. "Pending Review (8)". */
  count?: number;
}

export interface PillTabContext {
  $implicit: string;
}

/**
 * Pill-shaped tabs on top of the Angular Aria tabs pattern (roving focus, arrow keys,
 * Home/End, `aria-selected`/`aria-controls`). The panel content comes from a projected
 * `<ng-template let-tab>`; it is rendered only for the selected tab.
 *
 * ```html
 * <app-pill-tabs label="Work queue" [tabs]="tabs" [(selected)]="tab">
 *   <ng-template let-tab>…content of {{ tab }}…</ng-template>
 * </app-pill-tabs>
 * ```
 */
@Component({
  selector: 'app-pill-tabs',
  imports: [Tabs, TabList, Tab, TabPanel, TabContent, NgTemplateOutlet],
  templateUrl: './pill-tabs.html',
  styleUrl: './pill-tabs.scss',
})
export class PillTabs {
  readonly tabs = input.required<readonly PillTab[]>();
  /** Accessible name of the tab list. */
  readonly label = input.required<string>();
  readonly selected = model<string>();

  protected readonly panel = contentChild.required<TemplateRef<PillTabContext>>(TemplateRef);
}
