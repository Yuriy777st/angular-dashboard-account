import { CdkMenu, CdkMenuGroup, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject, input } from '@angular/core';
import { Role, Session } from '../../core/auth/session';
import { User } from '../../core/models/user.model';
import { Toaster } from '../../core/notifications/toaster';

interface RoleOption {
  role: Role;
  label: string;
  hint: string;
}

/** Avatar button with a menu to switch the mock role (underwriter / viewer). */
@Component({
  selector: 'app-user-menu',
  imports: [CdkMenuTrigger, CdkMenu, CdkMenuGroup, CdkMenuItemRadio],
  templateUrl: './user-menu.html',
  styleUrl: './user-menu.scss',
})
export class UserMenu {
  readonly user = input<User>();

  private readonly session = inject(Session);
  private readonly toaster = inject(Toaster);

  protected readonly role = this.session.role;
  protected readonly roles: readonly RoleOption[] = [
    { role: 'underwriter', label: 'Underwriter', hint: 'Full access' },
    { role: 'viewer', label: 'Viewer', hint: 'Read only' },
  ];

  protected readonly fullName = computed(() => {
    const user = this.user();
    return user ? `${user.firstName} ${user.lastName}` : 'User';
  });
  protected readonly initials = computed(() => {
    const user = this.user();
    return user ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase() : '';
  });

  protected selectRole(option: RoleOption): void {
    if (option.role === this.role()) return;
    this.session.setRole(option.role);
    this.toaster.info(`Role switched to ${option.label} (${option.hint.toLowerCase()}).`);
  }
}
