import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Account } from '../models/account.model';
import { SKIP_ERROR_TOAST } from '../http/http-context';
import { AccountsApi } from './accounts-api';

describe('AccountsApi', () => {
  let api: AccountsApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(AccountsApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('maps the query to json-server params and reads the total from X-Total-Count', async () => {
    const result = firstValueFrom(
      api.list({
        page: 2,
        pageSize: 10,
        search: ' D&O (US) ',
        sort: 'premium',
        order: 'desc',
        status: 'Active',
        appetite: 'High',
      }),
    );

    const req = http.expectOne((r) => r.url === '/api/accounts');
    const params = req.request.params;
    expect(params.get('_page')).toBe('2');
    expect(params.get('_limit')).toBe('10');
    expect(params.get('name_like')).toBe('D&O \\(US\\)');
    expect(params.get('_sort')).toBe('premium');
    expect(params.get('_order')).toBe('desc');
    expect(params.get('status')).toBe('Active');
    expect(params.get('appetite')).toBe('High');
    expect(params.has('line')).toBe(false);

    const items = [{ id: 101 }, { id: 102 }] as Account[];
    req.flush(items, { headers: { 'X-Total-Count': '24' } });

    expect(await result).toEqual({ items, total: 24 });
  });

  it('omits search and sort params when they are not set', () => {
    api.list({ page: 1, pageSize: 10, search: '   ' }).subscribe();

    const req = http.expectOne((r) => r.url === '/api/accounts');
    expect(req.request.params.keys()).toEqual(['_page', '_limit']);
    req.flush([]);
  });

  it('loads account messages newest first', () => {
    api.messages(103).subscribe();

    const req = http.expectOne((r) => r.url === '/api/accounts/103/messages');
    expect(req.request.params.get('_sort')).toBe('sentAt');
    expect(req.request.params.get('_order')).toBe('desc');
    req.flush([]);
  });

  it('creates an account and reports errors to the caller, not as a global toast', async () => {
    const draft = {
      name: 'Harbor Freight Co',
      segment: 'Retail',
      line: 'Property',
      broker: 'Lockton',
      underwriter: 'Arthur Reed',
      renewalDate: '2027-03-15',
      appetite: 'Medium' as const,
    };
    const created = firstValueFrom(api.create(draft));
    const request = http.expectOne({ method: 'POST', url: '/api/accounts' });
    expect(request.request.body).toEqual(draft);
    expect(request.request.context.get(SKIP_ERROR_TOAST)).toBe(true);
    request.flush({ id: 126, ...draft } as Account);
    expect((await created).id).toBe(126);
  });

  it('loads the new account choices once and checks names without a global toast', () => {
    api.options$.subscribe();
    api.options$.subscribe();
    http
      .expectOne('/api/account-options')
      .flush({ segments: [], lines: [], brokers: [], underwriters: [] });

    const check = api.uniqueNameRequest('Harbor Freight Co');
    expect(check.url).toBe('/api/accounts/check-unique');
    expect(check.params).toEqual({ name: 'Harbor Freight Co' });
    expect(check.context?.get(SKIP_ERROR_TOAST)).toBe(true);
  });
});
