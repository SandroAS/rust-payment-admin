import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { salesApi } from '@/api';
import type { SaleStatus } from '@/api';
import { FilterSelect } from '@/components/FilterSelect';
import { Money } from '@/components/Money';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { Card, EmptyState, ErrorAlert, PageHeader, Spinner } from '@/components/ui';
import { formatDateTime, humanize } from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';
import { useListParams } from '@/lib/useListParams';

const STATUSES: readonly SaleStatus[] = ['paid', 'partially_refunded', 'refunded'];

export function SalesListPage() {
  const { page, perPage, filter, setPage, setFilter } = useListParams('status', STATUSES);
  const params = { page, per_page: perPage, status: filter };
  const sales = useQuery({
    queryKey: queryKeys.sales.list(params),
    queryFn: () => salesApi.list(params),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="Sales" subtitle="Created automatically when a payment succeeds." />
      <Card actions={<FilterSelect label="Status" value={filter} options={STATUSES} onChange={setFilter} />}>
        {sales.isPending ? (
          <Spinner />
        ) : sales.isError ? (
          <ErrorAlert error={sales.error} />
        ) : sales.data.data.length === 0 ? (
          <EmptyState>No sales found.</EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Paid at</th>
                    <th>Product</th>
                    <th>Customer</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Refunded</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.data.data.map((sale) => (
                    <tr key={sale.id}>
                      <td>
                        <Link className="link" to={`/sales/${sale.id}`}>
                          {formatDateTime(sale.paid_at)}
                        </Link>
                      </td>
                      <td>{sale.product_name}</td>
                      <td>
                        <div>{sale.customer.name}</div>
                        <div className="text-xs text-slate-500">{sale.customer.email}</div>
                      </td>
                      <td>{humanize(sale.payment_method)}</td>
                      <td>
                        <Money cents={sale.amount_cents} currency={sale.currency} />
                      </td>
                      <td>
                        <Money cents={sale.refunded_cents} currency={sale.currency} />
                      </td>
                      <td>
                        <StatusBadge status={sale.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} perPage={perPage} total={sales.data.total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
