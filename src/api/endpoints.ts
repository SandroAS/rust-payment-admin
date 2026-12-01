import { http } from './http';
import type {
  ApproveRefundRequestResponse,
  AuthResponse,
  CreateProductInput,
  CreateRefundRequestInput,
  LoginInput,
  Paginated,
  PageParams,
  PaymentIntent,
  PaymentIntentListParams,
  Product,
  ProductListParams,
  ReconciliationRun,
  ReconciliationRunDetail,
  Refund,
  RefundListParams,
  RefundRequest,
  RefundRequestListParams,
  RegisterInput,
  RejectRefundRequestInput,
  Sale,
  SaleListParams,
  UpdatePaymentIntentInput,
  UpdateProductInput,
  UpdateSaleInput,
  User,
} from './types';

const id = (value: string) => encodeURIComponent(value);

export const authApi = {
  register: (input: RegisterInput) => http.post<AuthResponse>('/auth/register', input, { anonymous: true }),
  login: (input: LoginInput) => http.post<AuthResponse>('/auth/login', input, { anonymous: true }),
  me: () => http.get<User>('/auth/me'),
};

export const productsApi = {
  list: (params: ProductListParams = {}) => http.get<Paginated<Product>>('/products', { query: { ...params } }),
  get: (productId: string) => http.get<Product>(`/products/${id(productId)}`),
  create: (input: CreateProductInput) => http.post<Product>('/products', input),
  update: (productId: string, input: UpdateProductInput) => http.patch<Product>(`/products/${id(productId)}`, input),
  archive: (productId: string) => http.delete(`/products/${id(productId)}`),
};

export const paymentIntentsApi = {
  list: (params: PaymentIntentListParams = {}) =>
    http.get<Paginated<PaymentIntent>>('/payment-intents', { query: { ...params } }),
  get: (intentId: string) => http.get<PaymentIntent>(`/payment-intents/${id(intentId)}`),
  update: (intentId: string, input: UpdatePaymentIntentInput) =>
    http.patch<PaymentIntent>(`/payment-intents/${id(intentId)}`, input),
  cancel: (intentId: string) => http.post<PaymentIntent>(`/payment-intents/${id(intentId)}/cancel`),
};

export const salesApi = {
  list: (params: SaleListParams = {}) => http.get<Paginated<Sale>>('/sales', { query: { ...params } }),
  get: (saleId: string) => http.get<Sale>(`/sales/${id(saleId)}`),
  update: (saleId: string, input: UpdateSaleInput) => http.patch<Sale>(`/sales/${id(saleId)}`, input),
};

export const refundRequestsApi = {
  list: (params: RefundRequestListParams = {}) =>
    http.get<Paginated<RefundRequest>>('/refund-requests', { query: { ...params } }),
  get: (requestId: string) => http.get<RefundRequest>(`/refund-requests/${id(requestId)}`),
  create: (input: CreateRefundRequestInput) => http.post<RefundRequest>('/refund-requests', input),
  approve: (requestId: string, idempotencyKey: string) =>
    http.post<ApproveRefundRequestResponse>(`/refund-requests/${id(requestId)}/approve`, undefined, {
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
  reject: (requestId: string, input: RejectRefundRequestInput) =>
    http.post<RefundRequest>(`/refund-requests/${id(requestId)}/reject`, input),
};

export const refundsApi = {
  list: (params: RefundListParams = {}) => http.get<Paginated<Refund>>('/refunds', { query: { ...params } }),
  get: (refundId: string) => http.get<Refund>(`/refunds/${id(refundId)}`),
};

export const reconciliationApi = {
  listRuns: (params: PageParams = {}) =>
    http.get<Paginated<ReconciliationRun>>('/reconciliation/runs', { query: { ...params } }),
  getRun: (runId: string) => http.get<ReconciliationRunDetail>(`/reconciliation/runs/${id(runId)}`),
  runNow: () => http.post<ReconciliationRun>('/reconciliation/runs'),
};

/**
 * Walks a paginated endpoint (per_page = 100, the contract maximum) up to `maxPages`.
 * Used by the dashboard to aggregate KPIs, since the API has no summary endpoint.
 */
export async function fetchAllPages<T>(
  fetchPage: (params: PageParams) => Promise<Paginated<T>>,
  maxPages = 10,
): Promise<{ items: T[]; total: number; truncated: boolean }> {
  const items: T[] = [];
  let total = 0;
  for (let page = 1; page <= maxPages; page += 1) {
    const result = await fetchPage({ page, per_page: 100 });
    total = result.total;
    items.push(...result.data);
    if (items.length >= result.total || result.data.length === 0) {
      return { items, total, truncated: false };
    }
  }
  return { items, total, truncated: items.length < total };
}
