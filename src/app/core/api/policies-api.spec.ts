import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { SKIP_ERROR_TOAST } from '../http/http-context';
import { PoliciesApi } from './policies-api';

describe('PoliciesApi', () => {
  let api: PoliciesApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(PoliciesApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('checks policy number uniqueness without a global error toast', async () => {
    const result = firstValueFrom(api.isPolicyNoUnique('17030212', 5001));

    const req = http.expectOne((r) => r.url === '/api/policies/check-unique');
    expect(req.request.params.get('policyNo')).toBe('17030212');
    expect(req.request.params.get('excludeId')).toBe('5001');
    expect(req.request.context.get(SKIP_ERROR_TOAST)).toBe(true);
    req.flush({ unique: false });

    expect(await result).toBe(false);
  });

  it('sends only the changed fields when updating a policy', () => {
    api.update(5001, { renewalPremium: 630000 }).subscribe();

    const req = http.expectOne('/api/policies/5001');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ renewalPremium: 630000 });
    req.flush({});
  });
});
