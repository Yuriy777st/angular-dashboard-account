import { HttpTestingController, TestRequest } from '@angular/common/http/testing';

/**
 * Waits until a request to `url` is sent and returns it. Navigation runs guards and
 * resolvers asynchronously, so their requests are not there right after it starts.
 */
export async function nextRequest(
  http: HttpTestingController,
  url: string,
  attempts = 50,
): Promise<TestRequest> {
  for (let attempt = 0; ; attempt++) {
    try {
      return http.expectOne(url);
    } catch (error) {
      if (attempt >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve));
    }
  }
}
