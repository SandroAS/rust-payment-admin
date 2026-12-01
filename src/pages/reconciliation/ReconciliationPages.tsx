import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';
import { errorMessage, reconciliationApi } from '@/api';
import { Money } from '@/components/Money';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/useToast';
import { Button, Card, DetailList, EmptyState, ErrorAlert, PageHeader, Spinner } from '@/components/ui';
import { formatDateTime, humanize, shortId } from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';
import { useListParams } from '@/lib/useListParams';

const NO_FILTER: readonly never[] = [];
const POLL_MS = 3000;

export function ReconciliationRunsPage() {
  const { page, perPage, setPage } = useListParams('none', NO_FILTER);
  const params = { page, per_page: perPage };
  const runs = useQuery({
    queryKey: queryKeys.reconciliation.list(params),
    queryFn: () => reconciliationApi.listRuns(params),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (query.state.data?.data.some((run) => run.status === 'running') ? POLL_MS : false),
  });

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const notify = useToast();
  const runNow = useMutation({
    mutationFn: reconciliationApi.runNow,
    onSuccess: async (run) => {
      notify('Reconciliation started');
      await queryClient.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
      navigate(`/reconciliation/${run.id}`);
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  return (
    <>
      <PageHeader
        title="Reconciliation"
        subtitle="Compares your sales with the gateway. Runs automatically on a schedule, or on demand."
        actions={
          <Button loading={runNow.isPending} onClick={() => runNow.mutate()}>
            Run now
          </Button>
        }
      />
      <Card>
        {runs.isPending ? (
          <Spinner />
        ) : runs.isError ? (
          <ErrorAlert error={runs.error} />
        ) : runs.data.data.length === 0 ? (
          <EmptyState>No reconciliation runs yet.</EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Started</th>
                    <th>Trigger</th>
                    <th>Status</th>
                    <th className="text-right">Checked</th>
                    <th className="text-right">Matched</th>
                    <th className="text-right">Mismatched</th>
                    <th className="text-right">Fixed</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.data.data.map((run) => (
                    <tr key={run.id}>
                      <td>
                        <Link className="link" to={`/reconciliation/${run.id}`}>
                          {formatDateTime(run.started_at)}
                        </Link>
                      </td>
                      <td>{humanize(run.trigger)}</td>
                      <td>
                        <StatusBadge status={run.status} />
                      </td>
                      <td className="text-right tabular-nums">{run.checked}</td>
                      <td className="text-right tabular-nums">{run.matched}</td>
                      <td className={`text-right tabular-nums ${run.mismatched > 0 ? 'font-semibold text-amber-700' : ''}`}>
                        {run.mismatched}
                      </td>
                      <td className="text-right tabular-nums">{run.fixed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} perPage={perPage} total={runs.data.total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </>
  );
}

export function ReconciliationRunDetailPage() {
  const { runId = '' } = useParams();
  const run = useQuery({
    queryKey: queryKeys.reconciliation.detail(runId),
    queryFn: () => reconciliationApi.getRun(runId),
    refetchInterval: (query) => (query.state.data?.status === 'running' ? POLL_MS : false),
  });

  if (run.isPending) return <Spinner />;
  if (run.isError) return <ErrorAlert error={run.error} title="Could not load reconciliation run" />;
  const r = run.data;

  return (
    <>
      <PageHeader title={`Run ${shortId(r.id)}`} subtitle={`${humanize(r.trigger)} run`} actions={<StatusBadge status={r.status} />} />
      <Card title="Summary" className="mb-6">
        <DetailList
          items={[
            ['Started', formatDateTime(r.started_at)],
            ['Finished', r.finished_at ? formatDateTime(r.finished_at) : r.status === 'running' ? 'In progress…' : '—'],
            ['Checked', r.checked],
            ['Matched', r.matched],
            ['Mismatched', r.mismatched],
            ['Fixed', r.fixed],
          ]}
        />
      </Card>
      <Card title={`Items (${r.items.length})`}>
        {r.items.length === 0 ? (
          <EmptyState>{r.status === 'running' ? 'Checking sales…' : 'No items.'}</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Sale</th>
                  <th>Gateway charge</th>
                  <th>Local status</th>
                  <th>Gateway status</th>
                  <th>Local amount</th>
                  <th>Gateway amount</th>
                  <th>Action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link className="link font-mono text-xs" to={`/sales/${item.sale_id}`}>
                        {shortId(item.sale_id)}
                      </Link>
                    </td>
                    <td className="font-mono text-xs">{item.gateway_charge_id}</td>
                    <td>{humanize(item.local_status)}</td>
                    <td>{humanize(item.gateway_status)}</td>
                    <td>
                      <Money cents={item.local_amount_cents} />
                    </td>
                    <td className={item.local_amount_cents !== item.gateway_amount_cents ? 'font-semibold text-amber-700' : ''}>
                      <Money cents={item.gateway_amount_cents} />
                    </td>
                    <td>
                      <span className={`badge ${item.action === 'flagged' ? 'badge-amber' : item.action === 'status_updated' ? 'badge-blue' : 'badge-slate'}`}>
                        {humanize(item.action)}
                      </span>
                    </td>
                    <td className="whitespace-normal text-xs text-slate-600">{item.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
