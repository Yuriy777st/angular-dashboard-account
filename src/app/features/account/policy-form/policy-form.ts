import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { filter, firstValueFrom } from 'rxjs';
import { PoliciesApi } from '../../../core/api/policies-api';
import { fromIsoDate, toIsoDate } from '../../../core/domain/iso-date';
import { ClosableDialog } from '../../../core/routing/route-dialog';
import { DiscardConfirm } from '../../../shared/ui/discard-confirm/discard-confirm';
import {
  Policy,
  PolicyDraft,
  POLICY_LINES,
  POLICY_STATUSES,
  PolicyStatus,
} from '../../../core/models/policy.model';
import { LineIcon } from '../../../shared/ui/line-icon/line-icon';
import { AccountStore } from '../account-store';
import {
  hasTermError,
  policyTermValidator,
  POLICY_NO_PATTERN,
  TermErrorStateMatcher,
  uniquePolicyNo,
} from './policy-validators';

export interface PolicyFormData {
  /** The policy to edit; `null` adds a new one. */
  policy: Policy | null;
}

const MONEY_MAX = 1_000_000_000;
const money = (value: number | null) =>
  new FormControl<number | null>(value, [
    Validators.required,
    Validators.min(0),
    Validators.max(MONEY_MAX),
  ]);

export type PolicyFormGroup = FormGroup<{
  policyNo: FormControl<string>;
  line: FormControl<string>;
  status: FormControl<PolicyStatus>;
  effective: FormControl<Date | null>;
  expiration: FormControl<Date | null>;
  expiringTech: FormControl<number | null>;
  expiringPremium: FormControl<number | null>;
  renewalToTech: FormControl<number | null>;
  renewalTech: FormControl<number | null>;
  renewalPremium: FormControl<number | null>;
  lossRatio: FormControl<number | null>;
}>;

type FieldName = keyof PolicyFormGroup['controls'];

/** Labels for error messages and for focusing the first invalid field. */
const FIELD_LABELS: Record<FieldName, string> = {
  policyNo: 'Policy number',
  line: 'Line',
  status: 'Status',
  effective: 'Effective date',
  expiration: 'Expiration date',
  expiringTech: 'Expiring tech',
  expiringPremium: 'Expiring premium',
  renewalToTech: 'Renewal to tech',
  renewalTech: 'Renewal tech',
  renewalPremium: 'Renewal premium',
  lossRatio: 'Loss ratio',
};

/**
 * Add / edit policy form, shown in a CDK dialog, built with Angular Material form fields,
 * select and date range picker. Typed reactive form with sync validators, a cross-field
 * term rule and a debounced async uniqueness check of the policy number.
 * Saving is optimistic (the table updates at once); while the server answers the form is
 * locked, and on failure it stays open with the reason.
 */
@Component({
  selector: 'app-policy-form',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    LineIcon,
    DiscardConfirm,
  ],
  // Datepicker values are plain `Date` objects, shown in the app locale (M/d/yyyy).
  providers: [provideNativeDateAdapter()],
  templateUrl: './policy-form.html',
  styleUrl: './policy-form.scss',
})
export class PolicyForm implements ClosableDialog {
  private readonly store = inject(AccountStore);
  private readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly injector = inject(Injector);
  protected readonly data = inject<PolicyFormData>(DIALOG_DATA);
  private readonly discard = viewChild.required(DiscardConfirm);

  protected readonly lines = POLICY_LINES;
  protected readonly statuses = POLICY_STATUSES;
  protected readonly labels = FIELD_LABELS;
  protected readonly moneyFields: readonly FieldName[] = [
    'expiringTech',
    'expiringPremium',
    'renewalToTech',
    'renewalTech',
    'renewalPremium',
  ];
  protected readonly editing = this.data.policy !== null;
  protected readonly titleId = 'policy-dialog-title';
  protected readonly termMatcher = new TermErrorStateMatcher();

  readonly form: PolicyFormGroup = this.createForm(this.data.policy);

  /** Form status as a signal, so async validation results refresh the OnPush view. */
  protected readonly status = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });
  protected readonly checkingNumber = computed(
    () => this.status() === 'PENDING' && this.form.controls.policyNo.pending,
  );
  /** From the submit until the server answers, including the wait for the number check. */
  protected readonly submitting = signal(false);
  /** While the server saves: the fields are locked. */
  protected readonly saving = signal(false);
  /** Why the server refused the last save. */
  protected readonly serverError = signal<string | null>(null);

  private createForm(policy: Policy | null): PolicyFormGroup {
    const api = inject(PoliciesApi);
    return this.fb.group(
      {
        policyNo: this.fb.control(policy?.policyNo ?? '', {
          validators: [Validators.required, Validators.pattern(POLICY_NO_PATTERN)],
          asyncValidators: [uniquePolicyNo(api, policy?.id)],
        }),
        line: this.fb.control(policy?.line ?? '', Validators.required),
        status: this.fb.control<PolicyStatus>(policy?.status ?? 'Pending', Validators.required),
        effective: new FormControl<Date | null>(fromIsoDate(policy?.effective ?? null)),
        expiration: new FormControl<Date | null>(fromIsoDate(policy?.expiration ?? null)),
        expiringTech: money(policy?.expiringTech ?? 0),
        expiringPremium: money(policy?.expiringPremium ?? 0),
        renewalToTech: money(policy?.renewalToTech ?? null),
        renewalTech: money(policy?.renewalTech ?? null),
        renewalPremium: money(policy?.renewalPremium ?? null),
        lossRatio: new FormControl<number | null>(policy?.lossRatio ?? null, [
          Validators.min(0),
          Validators.max(200),
        ]),
      },
      { validators: policyTermValidator },
    );
  }

  protected termInvalid(): boolean {
    return hasTermError(this.form);
  }

  protected errorText(name: FieldName): string {
    const errors = this.form.controls[name].errors ?? {};
    const label = FIELD_LABELS[name];
    if (errors['required']) return `${label} is required.`;
    // Short, to fit on one line under the field; the field's label names it already.
    if (errors['pattern']) return 'Use 7 or 8 digits.';
    if (errors['matDatepickerParse']) return `${label} is not a valid date.`;
    if (errors['matEndDateInvalid']) return 'Expiration date must be after the effective date.';
    if (errors['taken']) return 'This number is already in use.';
    if (errors['min']) return `${label} cannot be negative.`;
    if (errors['max']) return `${label} is too large.`;
    return '';
  }

  /** The error under the date range: a field's own error first, then the term rule. */
  protected termText(): string {
    const own = this.errorText('effective') || this.errorText('expiration');
    if (own) return own;
    if (this.form.hasError('termOrder')) return 'Expiration date must be after the effective date.';
    return 'Effective and expiration dates are required unless the policy is pending.';
  }

  async submit(): Promise<void> {
    // Set before the wait below, so a second Enter or click cannot start another save.
    if (this.submitting()) return;
    this.submitting.set(true);
    try {
      await this.validateAndSave();
    } finally {
      this.submitting.set(false);
    }
  }

  private async validateAndSave(): Promise<void> {
    this.serverError.set(null);
    if (this.form.pending) {
      const settled = firstValueFrom(this.form.statusChanges.pipe(filter((s) => s !== 'PENDING')));
      // A check the form directive started when the field rendered reports its end without
      // a status event, so the wait above would never end: run pending checks again, with
      // events this time.
      for (const control of Object.values(this.form.controls)) {
        if (control.pending) control.updateValueAndValidity();
      }
      await settled;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }
    if (this.isUnchanged()) {
      this.dialogRef.close(false);
      return;
    }

    this.saving.set(true);
    // The fieldsets are disabled while saving (and `canClose` refuses); the form itself
    // stays enabled, because re-enabling it would run the async uniqueness check again.
    const result = await this.store.savePolicy(this.toDraft(), this.data.policy?.id);
    this.saving.set(false);

    if (result.ok) {
      this.dialogRef.close(true);
      return;
    }
    this.serverError.set(result.message);
    if (result.status === 409) {
      this.form.controls.policyNo.setErrors({ taken: true });
      this.focusFirstInvalid();
    }
  }

  hasChanges(): boolean {
    return this.form.dirty;
  }

  /** Closes at once when nothing changed; otherwise asks whether to discard the changes. */
  canClose(): Promise<boolean> {
    if (this.submitting()) return Promise.resolve(false);
    return this.hasChanges() ? this.discard().ask() : Promise.resolve(true);
  }

  protected async cancel(): Promise<void> {
    if (await this.canClose()) this.dialogRef.close(false);
  }

  private toDraft(): PolicyDraft {
    const value = this.form.getRawValue();
    return {
      accountId: this.store.account().id,
      policyNo: value.policyNo.trim(),
      line: value.line,
      status: value.status,
      effective: toIsoDate(value.effective),
      expiration: toIsoDate(value.expiration),
      expiringTech: value.expiringTech ?? 0,
      expiringPremium: value.expiringPremium ?? 0,
      renewalToTech: value.renewalToTech ?? 0,
      renewalTech: value.renewalTech ?? 0,
      renewalPremium: value.renewalPremium ?? 0,
      lossRatio: value.lossRatio,
    };
  }

  /**
   * Editing, and every value is still the policy's own (even if fields were changed and
   * changed back): there is nothing to save, so no request and no "updated" toast.
   */
  private isUnchanged(): boolean {
    const policy = this.data.policy;
    if (!policy) return false;
    const draft = this.toDraft();
    return (Object.keys(draft) as (keyof PolicyDraft)[]).every((key) => draft[key] === policy[key]);
  }

  private focusFirstInvalid(): void {
    // After the view shows the errors. Material marks the field, not always the control:
    // an empty required input gets aria-required, not aria-invalid.
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector('.mat-form-field-invalid')
          ?.querySelector<HTMLElement>('input, mat-select')
          ?.focus(),
      { injector: this.injector },
    );
  }
}
