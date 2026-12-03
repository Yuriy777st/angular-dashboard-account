import { computed, Service, signal } from '@angular/core';

export type Role = 'underwriter' | 'viewer';

const ROLE_STORAGE_KEY = 'ada.role';
const ROLES: readonly Role[] = ['underwriter', 'viewer'];

function readStoredRole(): Role {
  try {
    const stored = localStorage.getItem(ROLE_STORAGE_KEY);
    return ROLES.find((role) => role === stored) ?? 'underwriter';
  } catch {
    return 'underwriter';
  }
}

/**
 * Mock session: the current user's role, persisted in localStorage.
 * An underwriter can change data; a viewer can only read it.
 */
@Service()
export class Session {
  private readonly roleState = signal<Role>(readStoredRole());

  readonly role = this.roleState.asReadonly();
  readonly canEdit = computed(() => this.roleState() === 'underwriter');
  /** Mock bearer token sent by the auth interceptor. */
  readonly token = computed(() => `mock-${this.roleState()}`);

  setRole(role: Role): void {
    this.roleState.set(role);
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // Storage can be unavailable (private mode); the role then lives for this tab only.
    }
  }
}
