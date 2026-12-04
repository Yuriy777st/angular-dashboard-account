import { IconName } from '../../shared/ui/icon/icon';

export interface NavItem {
  label: string;
  path: string;
  icon: IconName;
}

/** Main navigation, in the order of the mockups. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: 'home' },
  { label: 'Accounts', path: '/accounts', icon: 'database' },
  { label: 'Brokers', path: '/brokers', icon: 'users' },
  { label: 'Submissions', path: '/submissions', icon: 'file-text' },
  { label: 'Organizations', path: '/organizations', icon: 'building' },
  { label: 'Goals & Rules', path: '/goals-rules', icon: 'target' },
  { label: 'Admin', path: '/admin', icon: 'key' },
];
