import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Session } from '../auth/session';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('adds the mock bearer token of the current role to API requests', () => {
    client.get('/api/accounts').subscribe();
    expect(http.expectOne('/api/accounts').request.headers.get('Authorization')).toBe(
      'Bearer mock-underwriter',
    );

    TestBed.inject(Session).setRole('viewer');
    client.get('/api/accounts').subscribe();
    expect(http.expectOne('/api/accounts').request.headers.get('Authorization')).toBe(
      'Bearer mock-viewer',
    );
  });

  it('does not send the token to other hosts', () => {
    client.get('https://example.com/data.json').subscribe();

    const req = http.expectOne('https://example.com/data.json');
    expect(req.request.headers.has('Authorization')).toBe(false);
  });
});
