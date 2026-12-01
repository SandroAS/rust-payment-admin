import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { errorMessage, refundRequestsApi } from '@/api';
import type { RefundRequest, RefundRequestStatus } from '@/api';
import { Field } from '@/components/Field';
import { FilterSelect } from '@/components/FilterSelect';
import { Money } from '@/components/Money';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/useToast';
import { Button, Card, EmptyState, ErrorAlert, Modal, PageHeader, Spinner } from '@/components/ui';
import { formatDateTime, humanize, shortId } from '@/lib/format';
import { newIdempotencyKey } from '@/lib/idempotency';
import { formatMoney } from '@/lib/money';
import { queryKeys } from '@/lib/queryKeys';
import { useListParams } from '@/lib/useListParams';

const STATUSES: readonly RefundRequestStatus[] = ['pending', 'approved', 'rejected'];

const rejectSchema = z.object({ reason: z.string().trim().min(1, 'Reason is required').max(500, 'Reason is too long') });
type RejectValues = z.infer<typeof rejectSchema>;

function RejectForm({ onSubmit, onCancel, loading }: {
  onSubmit: (reason: string) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RejectValues>({ resolver: zodResolver(rejectSchema), defaultValues: { reason: '' } });

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(({ reason }) => onSubmit(reason.trim()))} noValidate>
      <Field label="Rejection reason" error={errors.reason?.message}>
        <textarea className="input min-h-20" {...register('reason')} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" loading={loading}>
          Reject request
        </Button>
      </div>
    </form>
  );
}

type Dialog = { kind: 'approve' | 'reject'; request: RefundRequest } | null;

export function RefundRequestsPage() {
  const { page, perPage, filter, setPage, setFilter } = useListParams('status', STATUSES);
  const params = { page, per_page: perPage, status: filter };
  const requests = useQuery({
    queryKey: queryKeys.refundRequests.list(params),
    queryFn: () => refundRequestsApi.list(params),
    placeholderData: keepPreviousData,
  });

  const queryClient = useQueryClient();
  const notify = useToast();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  const refreshAfterDecision = () =>
    Promise.all(
      [queryKeys.refundRequests.all, queryKeys.refunds.all, queryKeys.sales.all, queryKeys.dashboard].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );

  const approve = useMutation({
    // The key is created by the click handler, so a retry of the same click reuses it
    // while a new click (e.g. after an error) gets a new one.
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      refundRequestsApi.approve(id, idempotencyKey),
    onSuccess: ({ refund }) => {
      notify(`Refund of ${formatMoney(refund.amount_cents)} ${refund.status === 'failed' ? 'failed' : 'approved'}`,
        refund.status === 'failed' ? 'error' : 'success');
      close();
      return refreshAfterDecision();
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => refundRequestsApi.reject(id, { reason }),
    onSuccess: () => {
      notify('Refund request rejected');
      close();
      return refreshAfterDecision();
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  return (
    <>
      <PageHeader title="Refund requests" subtitle="Requests from customers and from you. Approving refunds the charge on the gateway." />
      <Card actions={<FilterSelect label="Status" value={filter} options={STATUSES} onChange={setFilter} />}>
        {requests.isPending ? (
          <Spinner />
        ) : requests.isError ? (
          <ErrorAlert error={requests.error} />
        ) : requests.data.data.length === 0 ? (
          <EmptyState>No refund requests found.</EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Created</th>
                    <th>Sale</th>
                    <th>Amount</th>
                    <th>Requested by</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.data.data.map((request) => (
                    <tr key={request.id}>
                      <td>{formatDateTime(request.created_at)}</td>
                      <td>
                        <Link className="link font-mono text-xs" to={`/sales/${request.sale_id}`}>
                          {shortId(request.sale_id)}
                        </Link>
                      </td>
                      <td>
                        <Money cents={request.amount_cents} />
                      </td>
                      <td>{humanize(request.requested_by)}</td>
                      <td className="max-w-xs truncate whitespace-normal" title={request.reason}>
                        {request.reason}
                        {request.rejection_reason && (
                          <div className="text-xs text-rose-700">Rejected: {request.rejection_reason}</div>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={request.status} />
                      </td>
                      <td className="text-right">
                        {request.status === 'pending' ? (
                          <>
                            <Button variant="ghost" onClick={() => setDialog({ kind: 'approve', request })}>
                              Approve
                            </Button>
                            <Button
                              variant="ghost"
                              className="text-rose-700 hover:bg-rose-50"
                              onClick={() => setDialog({ kind: 'reject', request })}
                            >
                              Reject
                            </Button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} perPage={perPage} total={requests.data.total} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal title="Approve refund?" open={dialog?.kind === 'approve'} onClose={close}>
        {dialog && (
          <>
            <p className="text-sm text-slate-600">
              <strong>{formatMoney(dialog.request.amount_cents)}</strong> will be refunded to the customer through the
              payment gateway. This cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button
                loading={approve.isPending}
                onClick={() => approve.mutate({ id: dialog.request.id, idempotencyKey: newIdempotencyKey() })}
              >
                Confirm refund
              </Button>
            </div>
          </>
        )}
      </Modal>

      <Modal title="Reject refund request" open={dialog?.kind === 'reject'} onClose={close}>
        {dialog && (
          <RejectForm
            loading={reject.isPending}
            onCancel={close}
            onSubmit={(reason) => reject.mutate({ id: dialog.request.id, reason })}
          />
        )}
      </Modal>
    </>
  );
}
