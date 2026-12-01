import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { paymentIntentsApi } from '@/api';
import type { PaymentIntentStatus } from '@/api';
import { FilterSelect } from '@/components/FilterSelect';
import { Money } from '@/components/Money';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { Card, EmptyState, ErrorAlert, PageHeader, Spinner } from '@/components/ui';
import { formatDateTime, humanize, shortId } from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';
import { useListParams } from '@/lib/useListParams';

const INTENT_STATUSES: readonly PaymentIntentStatus[] = [
  'requires_confirmation',
  'processing',
  'succeeded',
  'failed',
  'canceled',
];

export function PaymentIntentsListPage() {
  const { page, perPage, filter, setPage, setFilter } = useListParams('status', INTENT_STATUSES);
  const params = { page, per_page: perPage, status: filter };
  const intents = useQuery({
    queryKey: queryKeys.paymentIntents.list(params),
    queryFn: () => paymentIntentsApi.list(params),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="Payment intents" subtitle="Every checkout attempt, successful or not." />
      <Card actions={<FilterSelect label="Status" value={filter} options={INTENT_STATUSES} onChange={setFilter} />}>
        {intents.isPending ? (
          <Spinner />
        ) : intents.isError ? (
          <ErrorAlert error={intents.error} />
        ) : intents.data.data.length === 0 ? (
          <EmptyState>No payment intents found.</EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Created</th>
                    <th>Customer</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {intents.data.data.map((intent) => (
                    <tr key={intent.id}>
                      <td>
                        <Link className="link font-mono text-xs" to={`/payment-intents/${intent.id}`}>
                          {shortId(intent.id)}
                        </Link>
                      </td>
                      <td>{formatDateTime(intent.created_at)}</td>
                      <td>{intent.customer.email}</td>
                      <td>
                        {humanize(intent.payment_method)}
                        {intent.payment_method === 'credit_card' && intent.installments > 1 && ` · ${intent.installments}x`}
                      </td>
                      <td>
                        <Money cents={intent.amount_cents} currency={intent.currency} />
                      </td>
                      <td>
                        <StatusBadge status={intent.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} perPage={perPage} total={intents.data.total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
