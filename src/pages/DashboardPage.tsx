import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Card, ErrorAlert, PageHeader, Spinner } from '@/components/ui';
import { formatMoney } from '@/lib/money';
import { queryKeys } from '@/lib/queryKeys';
import { loadDashboardKpis } from './dashboardKpis';


function Kpi({ label, value, to }: { label: string; value: string; to: string }) {
  return (
    <Link to={to} className="card block transition-shadow hover:shadow-md">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
    </Link>
  );
}

export function DashboardPage() {
  const kpis = useQuery({ queryKey: queryKeys.dashboard, queryFn: loadDashboardKpis });

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A quick view of your store." />
      {kpis.isPending ? (
        <Spinner />
      ) : kpis.isError ? (
        <ErrorAlert error={kpis.error} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi label="Sales" value={String(kpis.data.salesCount)} to="/sales" />
            <Kpi label="Gross sales" value={formatMoney(kpis.data.salesTotalCents)} to="/sales" />
            <Kpi label="Refunded" value={formatMoney(kpis.data.refundedTotalCents)} to="/refunds" />
            <Kpi
              label="Pending refund requests"
              value={String(kpis.data.pendingRefundRequests)}
              to="/refund-requests?status=pending"
            />
          </div>
          {kpis.data.truncated && (
            <p className="mt-3 text-xs text-slate-500">Totals computed from the 1,000 most recent records.</p>
          )}
          <Card className="mt-6" title="Shortcuts">
            <div className="flex flex-wrap gap-3 text-sm">
              <Link className="link" to="/products/new">New product</Link>
              <Link className="link" to="/refund-requests?status=pending">Review refund requests</Link>
              <Link className="link" to="/reconciliation">Reconciliation runs</Link>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
