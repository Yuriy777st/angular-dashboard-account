import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PoliciesApi } from '../../../core/api/policies-api';
import { Account } from '../../../core/models/account.model';
import { AccountStore, SaveResult } from '../account-store';
import { POLICIES } from '../testing/account-fixtures';
import { PolicyForm, PolicyFormData } from './policy-form';

describe('PolicyForm', () => {
  let savePolicy: ReturnType<typeof vi.fn<AccountStore['savePolicy']>>;
  let close: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    savePolicy = vi.fn<AccountStore['savePolicy']>(async (draft): Promise<SaveResult> => ({
      ok: true,
      policy: { ...draft, id: 1 },
    }));
    close = vi.fn();
    const store: Partial<AccountStore> = {
      account: signal({ id: 101 } as Account),
      savePolicy,
    };
    const api: Partial<PoliciesApi> = { isPolicyNoUnique: () => of(true) };
    TestBed.configureTestingModule({
      providers: [
        { provide: AccountStore, useValue: store },
        { provide: PoliciesApi, useValue: api },
        { provide: DialogRef, useValue: { close } },
        { provide: DIALOG_DATA, useValue: { policy: null } satisfies PolicyFormData },
      ],
    });
  });

  /** Fills the form the way a user does: the policy number last, as typed into its field. */
  const fill = (form: PolicyForm) => {
    form.form.patchValue({
      line: 'Property',
      status: 'Pending',
      effective: null,
      expiration: null,
      expiringTech: 0,
      expiringPremium: 0,
      renewalToTech: 1000,
      renewalTech: 1000,
      renewalPremium: 1000,
      lossRatio: null,
    });
    form.form.controls.policyNo.setValue('88887777');
  };

  it('saves once when submitted twice while the number check runs', async () => {
    const fixture = TestBed.createComponent(PolicyForm);
    const form = fixture.componentInstance;
    await fixture.whenStable();
    fill(form);
    expect(form.form.pending).toBe(true);

    const first = form.submit();
    const second = form.submit();
    await Promise.all([first, second]);

    expect(savePolicy).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('refuses to close while a submit waits for the number check', async () => {
    const fixture = TestBed.createComponent(PolicyForm);
    const form = fixture.componentInstance;
    await fixture.whenStable();
    fill(form);

    const submitted = form.submit();
    expect(await form.canClose()).toBe(false);
    await submitted;
  });

  describe('editing', () => {
    const policy = { ...POLICIES[1], accountId: 101 };

    const openEdit = async () => {
      TestBed.overrideProvider(DIALOG_DATA, { useValue: { policy } satisfies PolicyFormData });
      const fixture = TestBed.createComponent(PolicyForm);
      await fixture.whenStable();
      return fixture.componentInstance;
    };

    it('closes without saving when nothing changed, even after a change was undone', async () => {
      const form = await openEdit();
      form.form.controls.renewalPremium.setValue(1);
      form.form.controls.renewalPremium.setValue(policy.renewalPremium);

      await form.submit();

      expect(savePolicy).not.toHaveBeenCalled();
      expect(close).toHaveBeenCalledWith(false);
    });

    it('saves a changed policy', async () => {
      const form = await openEdit();
      form.form.controls.renewalPremium.setValue(policy.renewalPremium + 1000);

      await form.submit();

      expect(savePolicy).toHaveBeenCalledWith(
        expect.objectContaining({ renewalPremium: policy.renewalPremium + 1000 }),
        policy.id,
      );
      expect(close).toHaveBeenCalledWith(true);
    });
  });
});
