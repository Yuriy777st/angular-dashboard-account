import { HttpResourceRequest } from '@angular/common/http';
import {
  maxLength,
  minDate,
  required,
  schema,
  validate,
  validateHttp,
} from '@angular/forms/signals';
import { toIsoDate } from '../../../core/domain/iso-date';
import { AccountDraft, Appetite } from '../../../core/models/account.model';

/** The add account form's model. Empty choices are `''`; the datepicker needs `Date | null`. */
export interface AccountFormModel {
  name: string;
  segment: string;
  line: string;
  broker: string;
  underwriter: string;
  renewalDate: Date | null;
  appetite: Appetite | '';
}

export const ACCOUNT_NAME_MAX = 80;
export const UNIQUE_NAME_DEBOUNCE_MS = 400;

export const emptyAccountForm = (): AccountFormModel => ({
  name: '',
  segment: '',
  line: '',
  broker: '',
  underwriter: '',
  renewalDate: null,
  appetite: '',
});

interface AccountFormRules {
  /** The first day a renewal date may fall on (today). */
  earliestRenewal: Date;
  /** The request that checks a name is free, answering `{ unique: boolean }`. */
  uniqueNameRequest: (name: string) => HttpResourceRequest;
}

/**
 * Validation of the add account form (Signal Forms): required choices, a trimmed name of
 * limited length, a renewal date from today on, and a debounced server check that the
 * name is free. The check runs only once the sync rules pass, and a request still in
 * flight is cancelled when the name changes. If the check fails, it does not block the
 * form: the server checks the name again on save (409).
 */
export function accountFormSchema({ earliestRenewal, uniqueNameRequest }: AccountFormRules) {
  return schema<AccountFormModel>((path) => {
    required(path.name, { message: 'Account name is required.' });
    validate(path.name, ({ value }) =>
      value() && !value().trim()
        ? { kind: 'blank', message: 'Account name cannot be only spaces.' }
        : undefined,
    );
    maxLength(path.name, ACCOUNT_NAME_MAX, {
      message: `Use at most ${ACCOUNT_NAME_MAX} characters.`,
    });
    validateHttp(path.name, {
      debounce: UNIQUE_NAME_DEBOUNCE_MS,
      request: ({ value }) => {
        const name = value().trim();
        return name ? uniqueNameRequest(name) : undefined;
      },
      onSuccess: (response: { unique: boolean }) =>
        response.unique
          ? undefined
          : { kind: 'taken', message: 'An account with this name already exists.' },
      onError: () => undefined,
    });

    required(path.segment, { message: 'Segment is required.' });
    required(path.line, { message: 'Line of business is required.' });
    required(path.broker, { message: 'Broker is required.' });
    required(path.underwriter, { message: 'Underwriter is required.' });
    required(path.appetite, { message: 'Appetite is required.' });

    required(path.renewalDate, { message: 'Renewal date is required.' });
    minDate(path.renewalDate, earliestRenewal, {
      message: 'Renewal date cannot be in the past.',
    });
  });
}

/** The draft the API takes, from a valid form model. */
export function toAccountDraft(model: AccountFormModel): AccountDraft {
  return {
    name: model.name.trim(),
    segment: model.segment,
    line: model.line,
    broker: model.broker,
    underwriter: model.underwriter,
    renewalDate: toIsoDate(model.renewalDate) ?? '',
    appetite: model.appetite as Appetite,
  };
}
