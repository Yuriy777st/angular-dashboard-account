import {
  AbstractControl,
  AsyncValidatorFn,
  FormGroupDirective,
  NgForm,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { catchError, map, of, switchMap, timer } from 'rxjs';
import { PoliciesApi } from '../../../core/api/policies-api';

/** 7 or 8 digits, as in the mockups (e.g. 17030212). The server checks the same rule. */
export const POLICY_NO_PATTERN = /^\d{7,8}$/;
export const UNIQUE_CHECK_DEBOUNCE_MS = 400;

/**
 * Async validator: the policy number is not used by another policy. It waits for typing to
 * pause; Angular unsubscribes from the previous check on every new value, so with `timer`
 * + `switchMap` only the last value reaches the server and stale answers are dropped.
 * A failed check does not block the form: the server rejects duplicates anyway (409).
 */
export function uniquePolicyNo(api: PoliciesApi, excludeId?: number): AsyncValidatorFn {
  return (control: AbstractControl<string>) => {
    const policyNo = control.value.trim();
    if (!POLICY_NO_PATTERN.test(policyNo)) return of(null);
    return timer(UNIQUE_CHECK_DEBOUNCE_MS).pipe(
      switchMap(() => api.isPolicyNoUnique(policyNo, excludeId)),
      map((unique): ValidationErrors | null => (unique ? null : { taken: true })),
      catchError(() => of(null)),
    );
  };
}

interface PolicyDates {
  status: string;
  effective: Date | null;
  expiration: Date | null;
}

/**
 * Cross-field rules for the term: both dates are needed unless the policy is pending, and
 * the expiration date must come after the effective date. Errors are set on the group.
 */
export const policyTermValidator: ValidatorFn = (group) => {
  const { status, effective, expiration } = group.value as PolicyDates;
  if (status !== 'Pending' && (!effective || !expiration)) return { termRequired: true };
  if (effective && expiration && expiration.getTime() <= effective.getTime()) {
    return { termOrder: true };
  }
  return null;
};

/** The term rules above, as group errors, that the date fields show. */
export const hasTermError = (group: AbstractControl | null): boolean =>
  !!group && (group.hasError('termRequired') || group.hasError('termOrder'));

/**
 * Shows the date fields as invalid for their own errors and for the group's term errors,
 * once the user has touched them or submitted the form (Material's default timing).
 */
export class TermErrorStateMatcher implements ErrorStateMatcher {
  isErrorState(control: AbstractControl | null, form: FormGroupDirective | NgForm | null): boolean {
    const invalid = !!control?.invalid || hasTermError(control?.parent ?? null);
    return invalid && (!!control?.touched || !!form?.submitted);
  }
}
