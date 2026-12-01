import { http, HttpResponse } from 'msw';
import { API, apiError, db } from '@/test/handlers';
import { server } from '@/test/server';
import { buildUrl, createApiClient } from './client';
import { ApiError, toApiError } from './errors';

function makeClient(token: string | null = 'tok-123') {
  const onUnauthorized = vi.fn();
  const client = createApiClient({ baseUrl: API, getToken: () => token, onUnauthorized });
  return { client, onUnauthorized };
}

describe('buildUrl', () => {
  it('drops empty query values and encodes the rest', () => {
    expect(buildUrl(API, '/products', { page: 2, per_page: 20, active: false, status: undefined, q: '' })).toBe(
      `${API}/products?page=2&per_page=20&active=false`,
    );
  });
});

describe('api client', () => {
  it('sends the bearer token and JSON body', async () => {
    let seen: { auth: string | null; type: string | null; body: unknown } | undefined;
    server.use(
      http.post(`${API}/echo`, async ({ request }) => {
        seen = {
          auth: request.headers.get('Authorization'),
          type: request.headers.get('Content-Type'),
          body: await request.json(),
        };
        return HttpResponse.json({ ok: true }, { status: 201 });
      }),
    );
    const { client } = makeClient();

    await expect(client.post('/echo', { a: 1 })).resolves.toEqual({ ok: true });
    expect(seen).toEqual({ auth: 'Bearer tok-123', type: 'application/json', body: { a: 1 } });
  });

  it('omits Authorization for anonymous calls and when there is no token', async () => {
    const headers: Array<string | null> = [];
    server.use(
      http.get(`${API}/ping`, ({ request }) => {
        headers.push(request.headers.get('Authorization'));
        return HttpResponse.json({});
      }),
    );
    await makeClient('tok').client.get('/ping', { anonymous: true });
    await makeClient(null).client.get('/ping');
    expect(headers).toEqual([null, null]);
  });

  it('forwards extra headers such as Idempotency-Key', async () => {
    const { client } = makeClient('valid-jwt');
    await client.post('/refund-requests/rr-1/approve', undefined, { headers: { 'Idempotency-Key': 'key-1' } });
    expect(db.log.at(-1)?.headers.get('Idempotency-Key')).toBe('key-1');
  });

  it('maps the contract error envelope to ApiError', async () => {
    server.use(http.post(`${API}/products`, () => apiError(422, 'validation_error', 'price_cents must be > 0')));
    const { client } = makeClient();

    const error = await client.post('/products', {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, code: 'validation_error', message: 'price_cents must be > 0' });
  });

  it.each([
    [404, 'not_found'],
    [409, 'conflict'],
    [502, 'gateway_error'],
    [418, 'unknown_error'],
  ] as const)('falls back to the HTTP status (%i -> %s) when the body is not the envelope', async (status, code) => {
    server.use(http.get(`${API}/broken`, () => new HttpResponse('<html>oops</html>', { status })));
    const error = await makeClient().client.get('/broken').catch((e: unknown) => e);
    expect(error).toMatchObject({ status, code });
  });

  it('keeps invalid_state distinct from conflict even though both are 409', () => {
    const error = toApiError(409, { error: { code: 'invalid_state', message: 'not pending' } });
    expect(error.code).toBe('invalid_state');
  });

  it('turns network failures into network_error', async () => {
    server.use(http.get(`${API}/down`, () => HttpResponse.error()));
    const error = await makeClient().client.get('/down').catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 0, code: 'network_error' });
  });

  it('calls onUnauthorized on 401 for authenticated requests only', async () => {
    server.use(http.get(`${API}/secure`, () => apiError(401, 'unauthorized', 'expired')));

    const withToken = makeClient('expired');
    await expect(withToken.client.get('/secure')).rejects.toMatchObject({ code: 'unauthorized' });
    expect(withToken.onUnauthorized).toHaveBeenCalledTimes(1);

    // a failed login (no token yet) must not trigger the session-expired flow
    const anonymous = makeClient(null);
    await expect(anonymous.client.get('/secure')).rejects.toMatchObject({ status: 401 });
    expect(anonymous.onUnauthorized).not.toHaveBeenCalled();
  });

  it('resolves 204 responses to undefined', async () => {
    const { client } = makeClient('valid-jwt');
    await expect(client.delete('/products/p-1')).resolves.toBeUndefined();
  });
});
