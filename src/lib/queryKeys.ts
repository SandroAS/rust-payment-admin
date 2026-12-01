import type {
  PageParams,
  PaymentIntentListParams,
  ProductListParams,
  RefundListParams,
  RefundRequestListParams,
  SaleListParams,
} from '@/api';

export const queryKeys = {
  me: ['auth', 'me'] as const,
  dashboard: ['dashboard'] as const,
  products: {
    all: ['products'] as const,
    list: (params: ProductListParams) => ['products', 'list', params] as const,
    detail: (id: string) => ['products', 'detail', id] as const,
  },
  paymentIntents: {
    all: ['payment-intents'] as const,
    list: (params: PaymentIntentListParams) => ['payment-intents', 'list', params] as const,
    detail: (id: string) => ['payment-intents', 'detail', id] as const,
  },
  sales: {
    all: ['sales'] as const,
    list: (params: SaleListParams) => ['sales', 'list', params] as const,
    detail: (id: string) => ['sales', 'detail', id] as const,
  },
  refundRequests: {
    all: ['refund-requests'] as const,
    list: (params: RefundRequestListParams) => ['refund-requests', 'list', params] as const,
  },
  refunds: {
    all: ['refunds'] as const,
    list: (params: RefundListParams) => ['refunds', 'list', params] as const,
  },
  reconciliation: {
    all: ['reconciliation'] as const,
    list: (params: PageParams) => ['reconciliation', 'list', params] as const,
    detail: (id: string) => ['reconciliation', 'detail', id] as const,
  },
};
