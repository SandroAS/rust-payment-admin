import { http, HttpResponse } from 'msw';
import type { PathParams } from 'msw';
import type { ApiErrorCode, Paginated, PaymentIntent, Product, ReconciliationRunDetail, Refund, RefundRequest, Sale } from '@/api';
import { makeIntent, makeProduct, makeRefund, makeRefundRequest, makeRun, makeSale, user } from './fixtures';

export const API = 'http://api.test/api/v1';
export const VALID_TOKEN = 'valid-jwt';

/** In-memory backend state, reset before every test. */
export const db = {
  products: [] as Product[],
  intents: [] as PaymentIntent[],
  sales: [] as Sale[],
  refundRequests: [] as RefundRequest[],
  refunds: [] as Refund[],
  runs: [] as ReconciliationRunDetail[],
  /** Requests seen by the mock server (for asserting headers/bodies). */
  log: [] as Array<{ method: string; path: string; headers: Headers; body: unknown }>,
};

export function resetDb() {
  db.products = [makeProduct(), makeProduct({ id: 'p-2', name: 'Old ebook', price_cents: 990, active: false })];
  db.intents = [makeIntent()];
  db.sales = [makeSale()];
  db.refundRequests = [makeRefundRequest()];
  db.refunds = [makeRefund()];
  db.runs = [makeRun()];
  db.log = [];
}

export const apiError = (status: number, code: ApiErrorCode, message: string) =>
  HttpResponse.json({ error: { code, message } }, { status });

function paginate<T>(items: T[], url: URL): Paginated<T> {
  const page = Number(url.searchParams.get('page') ?? 1);
  const perPage = Math.min(Number(url.searchParams.get('per_page') ?? 20), 100);
  return { data: items.slice((page - 1) * perPage, page * perPage), page, per_page: perPage, total: items.length };
}

function byStatus<T extends { status: string }>(items: T[], url: URL) {
  const status = url.searchParams.get('status');
  return status ? items.filter((item) => item.status === status) : items;
}

export async function record(request: Request) {
  const text = request.method === 'GET' ? '' : await request.clone().text();
  db.log.push({
    method: request.method,
    path: new URL(request.url).pathname.replace('/api/v1', ''),
    headers: request.headers,
    body: text ? (JSON.parse(text) as unknown) : undefined,
  });
}

const authorized = (request: Request) => request.headers.get('Authorization') === `Bearer ${VALID_TOKEN}`;
const unauthorized = () => apiError(401, 'unauthorized', 'missing or invalid token');

/** Wraps an authenticated route handler with logging + bearer check. */
function authed(
  handler: (args: { request: Request; params: PathParams; url: URL }) => Response | Promise<Response>,
) {
  return async ({ request, params }: { request: Request; params: PathParams }) => {
    await record(request);
    if (!authorized(request)) return unauthorized();
    return handler({ request, params, url: new URL(request.url) });
  };
}

export const handlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    await record(request);
    const body = (await request.json()) as { email: string; password: string };
    if (body.email === user.email && body.password === 'secret123') {
      return HttpResponse.json({ token: VALID_TOKEN, user });
    }
    return apiError(401, 'unauthorized', 'invalid credentials');
  }),

  http.post(`${API}/auth/register`, async ({ request }) => {
    await record(request);
    const body = (await request.json()) as { name: string; email: string };
    if (body.email === user.email) return apiError(409, 'conflict', 'email already registered');
    return HttpResponse.json({ token: VALID_TOKEN, user: { ...user, name: body.name, email: body.email } }, { status: 201 });
  }),

  http.get(`${API}/auth/me`, authed(() => HttpResponse.json(user))),

  http.get(
    `${API}/products`,
    authed(({ url }) => {
      const active = url.searchParams.get('active');
      const items = active === null ? db.products : db.products.filter((p) => String(p.active) === active);
      return HttpResponse.json(paginate(items, url));
    }),
  ),
  http.get(
    `${API}/products/:id`,
    authed(({ params }) => {
      const product = db.products.find((p) => p.id === params.id);
      return product ? HttpResponse.json(product) : apiError(404, 'not_found', 'product not found');
    }),
  ),
  http.post(
    `${API}/products`,
    authed(async ({ request }) => {
      const body = (await request.json()) as Partial<Product>;
      if (!body.price_cents || body.price_cents <= 0) {
        return apiError(422, 'validation_error', 'price_cents must be > 0');
      }
      const product = makeProduct({ ...body, id: `p-${db.products.length + 1}` });
      db.products.push(product);
      return HttpResponse.json(product, { status: 201 });
    }),
  ),
  http.patch(
    `${API}/products/:id`,
    authed(async ({ request, params }) => {
      const index = db.products.findIndex((p) => p.id === params.id);
      if (index < 0) return apiError(404, 'not_found', 'product not found');
      const updated = { ...db.products[index]!, ...((await request.json()) as Partial<Product>), updated_at: new Date().toISOString() };
      db.products[index] = updated;
      return HttpResponse.json(updated);
    }),
  ),
  http.delete(
    `${API}/products/:id`,
    authed(({ params }) => {
      db.products = db.products.filter((p) => p.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  http.get(`${API}/sales`, authed(({ url }) => HttpResponse.json(paginate(byStatus(db.sales, url), url)))),
  http.get(
    `${API}/sales/:id`,
    authed(({ params }) => {
      const sale = db.sales.find((s) => s.id === params.id);
      return sale ? HttpResponse.json(sale) : apiError(404, 'not_found', 'sale not found');
    }),
  ),

  http.get(`${API}/refunds`, authed(({ url }) => HttpResponse.json(paginate(byStatus(db.refunds, url), url)))),

  http.get(
    `${API}/refund-requests`,
    authed(({ url }) => HttpResponse.json(paginate(byStatus(db.refundRequests, url), url))),
  ),
  http.post(
    `${API}/refund-requests`,
    authed(async ({ request }) => {
      const body = (await request.json()) as { sale_id: string; amount_cents?: number; reason: string };
      const sale = db.sales.find((s) => s.id === body.sale_id);
      if (!sale) return apiError(404, 'not_found', 'sale not found');
      const created = makeRefundRequest({
        id: `rr-${db.refundRequests.length + 1}`,
        sale_id: sale.id,
        amount_cents: body.amount_cents ?? sale.amount_cents - sale.refunded_cents,
        reason: body.reason,
        requested_by: 'merchant',
      });
      db.refundRequests.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.post(
    `${API}/refund-requests/:id/approve`,
    authed(({ params }) => {
      const request = db.refundRequests.find((r) => r.id === params.id);
      if (!request) return apiError(404, 'not_found', 'refund request not found');
      if (request.status !== 'pending') return apiError(409, 'invalid_state', 'refund request is not pending');
      const refund = makeRefund({ id: `rf-${db.refunds.length + 1}`, refund_request_id: request.id, amount_cents: request.amount_cents });
      request.status = 'approved';
      request.refund_id = refund.id;
      db.refunds.push(refund);
      return HttpResponse.json({ refund_request: request, refund });
    }),
  ),
  http.post(
    `${API}/refund-requests/:id/reject`,
    authed(async ({ request, params }) => {
      const found = db.refundRequests.find((r) => r.id === params.id);
      if (!found) return apiError(404, 'not_found', 'refund request not found');
      if (found.status !== 'pending') return apiError(409, 'invalid_state', 'refund request is not pending');
      const { reason } = (await request.json()) as { reason: string };
      found.status = 'rejected';
      found.rejection_reason = reason;
      return HttpResponse.json(found);
    }),
  ),

  http.get(`${API}/payment-intents`, authed(({ url }) => HttpResponse.json(paginate(byStatus(db.intents, url), url)))),
  http.get(
    `${API}/payment-intents/:id`,
    authed(({ params }) => {
      const intent = db.intents.find((i) => i.id === params.id);
      return intent ? HttpResponse.json(intent) : apiError(404, 'not_found', 'payment intent not found');
    }),
  ),
  http.patch(
    `${API}/payment-intents/:id`,
    authed(async ({ request, params }) => {
      const intent = db.intents.find((i) => i.id === params.id);
      if (!intent) return apiError(404, 'not_found', 'payment intent not found');
      const { metadata } = (await request.json()) as { metadata: Record<string, string> };
      Object.assign(intent, { metadata, updated_at: new Date().toISOString() });
      return HttpResponse.json(intent);
    }),
  ),
  http.post(
    `${API}/payment-intents/:id/cancel`,
    authed(({ params }) => {
      const intent = db.intents.find((i) => i.id === params.id);
      if (!intent) return apiError(404, 'not_found', 'payment intent not found');
      if (intent.status !== 'requires_confirmation' && intent.status !== 'processing') {
        return apiError(409, 'invalid_state', 'payment intent cannot be canceled');
      }
      Object.assign(intent, { status: 'canceled', updated_at: new Date().toISOString() });
      return HttpResponse.json(intent);
    }),
  ),

  http.get(
    `${API}/reconciliation/runs`,
    authed(({ url }) => {
      const list = db.runs.map(({ items: _items, ...run }) => run);
      return HttpResponse.json(paginate(list, url));
    }),
  ),
  http.get(
    `${API}/reconciliation/runs/:id`,
    authed(({ params }) => {
      const run = db.runs.find((r) => r.id === params.id);
      return run ? HttpResponse.json(run) : apiError(404, 'not_found', 'run not found');
    }),
  ),
  http.post(
    `${API}/reconciliation/runs`,
    authed(() => {
      const run = makeRun({ id: `run-${db.runs.length + 1}`, status: 'completed', checked: 0, matched: 0, mismatched: 0, fixed: 0 });
      db.runs.unshift(run);
      const { items: _items, ...summary } = run;
      return HttpResponse.json(summary, { status: 202 });
    }),
  ),
];
