import type { Customer, PaymentIntent, Product, ReconciliationRunDetail, Refund, RefundRequest, Sale, User } from '@/api';

const NOW = '2026-11-20T12:00:00Z';

export const user: User = { id: 'u-1', name: 'Ana', email: 'ana@shop.com', created_at: NOW };

export const customer: Customer = {
  name: 'João',
  email: 'joao@mail.com',
  document: '12345678909',
  phone: null,
};

export const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'p-1',
  name: 'Rust course',
  description: 'Learn Rust',
  price_cents: 19990,
  currency: 'BRL',
  active: true,
  created_at: NOW,
  updated_at: NOW,
  ...overrides,
});

export const makeSale = (overrides: Partial<Sale> = {}): Sale => ({
  id: 's-1',
  payment_intent_id: 'pi-1',
  product_id: 'p-1',
  product_name: 'Rust course',
  quantity: 1,
  amount_cents: 19990,
  refunded_cents: 0,
  currency: 'BRL',
  payment_method: 'credit_card',
  status: 'paid',
  customer,
  gateway_charge_id: 'ch_1',
  notes: null,
  paid_at: NOW,
  created_at: NOW,
  updated_at: NOW,
  ...overrides,
});

export const makeRefundRequest = (overrides: Partial<RefundRequest> = {}): RefundRequest => ({
  id: 'rr-1',
  sale_id: 's-1',
  amount_cents: 5000,
  reason: 'Changed my mind',
  requested_by: 'customer',
  status: 'pending',
  rejection_reason: null,
  refund_id: null,
  created_at: NOW,
  updated_at: NOW,
  ...overrides,
});

export const makeRefund = (overrides: Partial<Refund> = {}): Refund => ({
  id: 'rf-1',
  sale_id: 's-1',
  refund_request_id: 'rr-1',
  amount_cents: 5000,
  status: 'succeeded',
  gateway_charge_id: 'ch_1',
  failure_reason: null,
  created_at: NOW,
  updated_at: NOW,
  ...overrides,
});

export const makeRun = (overrides: Partial<ReconciliationRunDetail> = {}): ReconciliationRunDetail => ({
  id: 'run-1',
  trigger: 'manual',
  status: 'completed',
  checked: 2,
  matched: 1,
  mismatched: 1,
  fixed: 1,
  started_at: NOW,
  finished_at: NOW,
  items: [],
  ...overrides,
});

export const makeIntent = (overrides: Partial<PaymentIntent> = {}): PaymentIntent => ({
  id: 'pi-1',
  product_id: 'p-1',
  quantity: 1,
  amount_cents: 19990,
  currency: 'BRL',
  payment_method: 'pix',
  installments: 1,
  status: 'processing',
  customer,
  gateway_order_id: 'or_1',
  gateway_charge_id: 'ch_1',
  failure_reason: null,
  pix: { qr_code: '000201...', qr_code_url: 'https://pix.test/qr.png', expires_at: NOW },
  sale_id: null,
  metadata: { campaign: 'black-friday' },
  created_at: NOW,
  updated_at: NOW,
  ...overrides,
});
