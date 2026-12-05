import { Component, computed, inject, output, signal } from '@angular/core';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import { AccountStore } from '../account-store';
import { WinnabilityPanel } from '../winnability-panel/winnability-panel';

interface DetailsGroup {
  id: string;
  title: string;
  items: readonly { id: string; label: string }[];
}

/** Sections of the account details; only Winnability has content in this demo. */
export const DETAILS_GROUPS: readonly DetailsGroup[] = [
  {
    id: 'decision',
    title: 'Decision support',
    items: [
      { id: 'winnability', label: 'Winnability' },
      { id: 'exposure', label: 'Exposure Review & Suggested Coverage' },
      { id: 'strategy', label: 'Portfolio Strategy Alignment' },
      { id: 'broker', label: 'Broker Analytics' },
    ],
  },
  {
    id: 'risk',
    title: 'Risk assessment',
    items: [
      { id: 'loss-history', label: 'Loss History' },
      { id: 'exposure-analysis', label: 'Exposure Analysis' },
      { id: 'catastrophe', label: 'Catastrophe Modeling' },
      { id: 'claims', label: 'Claims Review' },
      { id: 'loss-control', label: 'Loss Control' },
      { id: 'financials', label: 'Financial Strength' },
    ],
  },
  {
    id: 'documents',
    title: 'Documents and compliance',
    items: [
      { id: 'documents', label: 'Documents' },
      { id: 'compliance', label: 'Compliance Checklist' },
    ],
  },
];

/** Section menu on the left, the chosen section on the right. */
@Component({
  selector: 'app-account-details',
  imports: [WinnabilityPanel, StateMessage],
  templateUrl: './account-details.html',
  styleUrl: './account-details.scss',
})
export class AccountDetails {
  protected readonly store = inject(AccountStore);
  readonly action = output<string>();

  protected readonly groups = DETAILS_GROUPS;
  protected readonly selected = signal('winnability');
  protected readonly expanded = signal<ReadonlySet<string>>(new Set(['decision']));

  protected readonly selectedLabel = computed(
    () =>
      DETAILS_GROUPS.flatMap((group) => group.items).find((item) => item.id === this.selected())
        ?.label ?? '',
  );

  protected toggle(groupId: string): void {
    this.expanded.update((open) => {
      const next = new Set(open);
      if (!next.delete(groupId)) next.add(groupId);
      return next;
    });
  }
}
