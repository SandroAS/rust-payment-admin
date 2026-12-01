import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { refundsApi } from '@/api';
import type { RefundStatus } from '@/api';
import { FilterSelect } from '@/components/FilterSelect';
import { Money } from '@/components/Money';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { Card, EmptyState, ErrorAlert, PageHeader, Spinner } from '@/components/ui';
import { formatDateTime, shortId } from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';
import { useListParams } from '@/lib/useListParams';

const STATUSES: readonly RefundStatus[] = ['pending', 'succeeded', 'failed'];

export function RefundsPage() {
  const { page, perPage, filter, setPage, setFilter } = useListParams('status', STATUSES);
  const params = { page, per_page: perPage, status: filter };
  const refunds = useQuery({
    queryKey: queryKeys.refunds.list(params),
    queryFn: () => refundsApi.list(params),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="Refunds" subtitle="Refunds executed on the payment gateway." />
      <Card actions={<FilterSelect label="Status" value={filter} options={STATUSES} onChange={setFilter} />}>
        {refunds.isPending ? (
          <Spinner />
        ) : refunds.isError ? (
          <ErrorAlert error={refunds.error} />
        ) : refunds.data.data.length === 0 ? (
          <EmptyState>No refunds found.</EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Created</th>
                    <th>Sale</th>
                    <th>Amount</th>
                    <th>Gateway charge</th>
                    <th>Status</th>
                    <th>Failure</th>
                  </tr>
                </thead>
                <tbody>
                  {refunds.data.data.map((refund) => (
                    <tr key={refund.id}>
                      <td>{formatDateTime(refund.created_at)}</td>
                      <td>
                        <Link className="link font-mono text-xs" to={`/sales/${refund.sale_id}`}>
                          {shortId(refund.sale_id)}
                        </Link>
                      </td>
                      <td>
                        <Money cents={refund.amount_cents} />
                      </td>
                      <td className="font-mono text-xs">{refund.gateway_charge_id}</td>
                      <td>
                        <StatusBadge status={refund.status} />
                      </td>
                      <td className="text-xs text-rose-700">{refund.failure_reason ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} perPage={perPage} total={refunds.data.total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
