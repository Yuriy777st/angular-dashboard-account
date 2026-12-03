import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Toaster } from '../notifications/toaster';
import { errorInterceptor } from './error-interceptor';
import { skipErrorToast } from './http-context';

describe('errorInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let toaster: Toaster;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    toaster = TestBed.inject(Toaster);
  });

  afterEach(() => http.verify());

  const messages = () => toaster.toasts().map((t) => `${t.kind}: ${t.message}`);

  it('shows a friendly toast for server errors and re-throws the error', async () => {
    const request = firstValueFrom(client.get('/api/news'));
    http.expectOne('/api/news').flush(null, { status: 500, statusText: 'Server Error' });

    await expect(request).rejects.toMatchObject({ status: 500 });
    expect(messages()).toEqual(['error: Something went wrong on our side. Please try again.']);
  });

  it('uses the server message for conflicts', async () => {
    const request = firstValueFrom(client.post('/api/policies', {}));
    http
      .expectOne('/api/policies')
      .flush(
        { message: 'Policy number 17030212 already exists' },
        { status: 409, statusText: 'Conflict' },
      );

    await expect(request).rejects.toBeTruthy();
    expect(messages()).toEqual(['error: Policy number 17030212 already exists']);
  });

  it('stays silent when the request opts out of the global toast', async () => {
    const request = firstValueFrom(client.get('/api/me', { context: skipErrorToast() }));
    http.expectOne('/api/me').flush(null, { status: 404, statusText: 'Not Found' });

    await expect(request).rejects.toBeTruthy();
    expect(messages()).toEqual([]);
  });
});
