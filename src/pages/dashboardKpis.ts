import { fetchAllPages, refundRequestsApi, refundsApi, salesApi } from '@/api';

export interface DashboardKpis {
  salesCount: number;
  salesTotalCents: number;
  refundedTotalCents: number;
  pendingRefundRequests: number;
  truncated: boolean;
}

/**
 * The API has no aggregate endpoint, so KPIs are derived from list endpoints:
 * sales are summed across pages (capped), succeeded refunds likewise, and pending
 * refund requests come straight from the `total` of a filtered page.
 */
export async function loadDashboardKpis(): Promise<DashboardKpis> {
  const [sales, refunds, pending] = await Promise.all([
    fetchAllPages((p) => salesApi.list(p)),
    fetchAllPages((p) => refundsApi.list({ ...p, status: 'succeeded' })),
    refundRequestsApi.list({ status: 'pending', page: 1, per_page: 1 }),
  ]);
  return {
    salesCount: sales.total,
    salesTotalCents: sales.items.reduce((sum, sale) => sum + sale.amount_cents, 0),
    refundedTotalCents: refunds.items.reduce((sum, refund) => sum + refund.amount_cents, 0),
    pendingRefundRequests: pending.total,
    truncated: sales.truncated || refunds.truncated,
  };
}
