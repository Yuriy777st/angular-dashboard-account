import { DialogRef } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FieldTree, form, FormField, ReadonlyFieldTree, submit } from '@angular/forms/signals';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { filter, firstValueFrom, map } from 'rxjs';
import { AccountsApi } from '../../../core/api/accounts-api';
import { UsersApi } from '../../../core/api/users-api';
import { httpErrorMessage } from '../../../core/http/http-error-message';
import { Account, APPETITES } from '../../../core/models/account.model';
import { Toaster } from '../../../core/notifications/toaster';
import { ClosableDialog } from '../../../core/routing/route-dialog';
import { dataOf, LOADING, toLoadState } from '../../../core/state/load-state';
import { DiscardConfirm } from '../../../shared/ui/discard-confirm/discard-confirm';
import { accountFormSchema, emptyAccountForm, toAccountDraft } from './account-form-schema';

/**
 * Texts for errors that Material's datepicker adds itself (they carry no message). Its
 * min-date error has none here: the schema's `minDate` rule reports the same thing.
 */
const MATERIAL_ERROR_TEXT: Readonly<Record<string, string>> = {
  matDatepickerParse: 'Enter the date as M/D/YYYY.',
};

const startOfToday = (): Date => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/**
 * Add account form, shown in a CDK dialog. Built with Signal Forms (the policy form uses
 * typed reactive forms): the model is a signal, the rules live in `accountFormSchema`, and
 * `submit()` marks the fields touched, blocks while the name check runs, and puts a
 * server's "name taken" answer on the name field. Saving is not optimistic: the list is
 * paged and sorted on the server, so the new account opens once it exists.
 */
@Component({
  selector: 'app-account-form',
  imports: [
    FormField,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    DiscardConfirm,
  ],
  // Datepicker values are plain `Date` objects, shown in the app locale (M/d/yyyy).
  providers: [provideNativeDateAdapter()],
  templateUrl: './account-form.html',
  styleUrl: './account-form.scss',
})
export class AccountForm implements ClosableDialog {
  private readonly api = inject(AccountsApi);
  private readonly dialogRef = inject<DialogRef<Account, AccountForm>>(DialogRef);
  private readonly toaster = inject(Toaster);
  private readonly injector = inject(Injector);
  private readonly discard = viewChild.required(DiscardConfirm);

  protected readonly titleId = 'account-dialog-title';
  protected readonly appetites = APPETITES;
  protected readonly earliestRenewal = startOfToday();

  /** Segments, lines, brokers and underwriters to choose from. */
  protected readonly options = toSignal(toLoadState(this.api.options$), {
    initialValue: LOADING,
  });
  protected readonly choices = computed(
    () => dataOf(this.options()) ?? { segments: [], lines: [], brokers: [], underwriters: [] },
  );

  protected readonly model = signal(emptyAccountForm());
  protected readonly accountForm = form(
    this.model,
    accountFormSchema({
      earliestRenewal: this.earliestRenewal,
      uniqueNameRequest: (name) => this.api.uniqueNameRequest(name),
    }),
  );

  protected readonly saving = computed(() => this.accountForm().submitting());
  /** From the submit until the server answers, including the wait for the name check. */
  private readonly submitStarted = signal(false);
  protected readonly submitBusy = computed(() => this.submitStarted() || this.saving());
  protected readonly checkingName = computed(() => this.accountForm.name().pending());
  protected readonly serverError = signal('');

  private readonly settled$ = toObservable(computed(() => !this.accountForm().pending()));

  constructor() {
    // The current user underwrites a new account unless the user picks someone else.
    const me = toSignal(
      inject(UsersApi).me$.pipe(map((user) => `${user.firstName} ${user.lastName}`)),
    );
    effect(() => {
      const name = me();
      if (!name || !this.choices().underwriters.includes(name)) return;
      untracked(() => {
        if (!this.model().underwriter) this.model.update((m) => ({ ...m, underwriter: name }));
      });
    });
  }

  /** The first error of a field that has a text, once the user has left it or tried to save. */
  protected errorText(field: FieldTree<unknown>): string {
    const state = field();
    if (!state.touched()) return '';
    const texts = state.errors().map((error) => error.message ?? MATERIAL_ERROR_TEXT[error.kind]);
    return texts.find(Boolean) ?? '';
  }

  protected async save(): Promise<void> {
    // Set before the wait below, so a second Enter or click cannot start another create.
    if (this.submitBusy()) return;
    this.submitStarted.set(true);
    try {
      await this.validateAndCreate();
    } finally {
      this.submitStarted.set(false);
    }
  }

  private async validateAndCreate(): Promise<void> {
    this.serverError.set('');
    // A name check still running decides whether the form is valid: wait for it.
    await firstValueFrom(this.settled$.pipe(filter(Boolean)));

    await submit(this.accountForm, {
      ignoreValidators: 'none',
      onInvalid: () => this.focusFirstInvalid(),
      action: async () => {
        try {
          const account = await firstValueFrom(this.api.create(toAccountDraft(this.model())));
          this.toaster.success(`Account ${account.name} created.`);
          this.dialogRef.close(account);
          return undefined;
        } catch (error) {
          if (error instanceof HttpErrorResponse && error.status === 409) {
            // Someone took the name after the check: show it on the field.
            this.focusLater(this.accountForm.name);
            return {
              kind: 'taken',
              message: 'An account with this name already exists.',
              fieldTree: this.accountForm.name,
            };
          }
          this.serverError.set(
            error instanceof HttpErrorResponse
              ? httpErrorMessage(error)
              : 'The account was not created.',
          );
          return undefined;
        }
      },
    });
  }

  hasChanges(): boolean {
    return this.accountForm().dirty();
  }

  /** Closes at once when nothing changed; otherwise asks whether to discard the changes. */
  canClose(): Promise<boolean> {
    if (this.submitBusy()) return Promise.resolve(false);
    return this.hasChanges() ? this.discard().ask() : Promise.resolve(true);
  }

  protected async cancel(): Promise<void> {
    if (await this.canClose()) this.dialogRef.close();
  }

  private focusFirstInvalid(): void {
    const first = this.accountForm().errorSummary()[0]?.fieldTree;
    if (first) this.focusLater(first);
  }

  /** Focuses a field's control after the view shows its error. */
  private focusLater(field: ReadonlyFieldTree<unknown>): void {
    afterNextRender(() => field().focusBoundControl(), { injector: this.injector });
  }
}
