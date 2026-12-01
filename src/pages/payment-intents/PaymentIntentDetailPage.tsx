import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { errorMessage, paymentIntentsApi } from '@/api';
import type { PaymentIntent } from '@/api';
import { Money } from '@/components/Money';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/useToast';
import { Button, Card, DetailList, ErrorAlert, Modal, PageHeader, Spinner } from '@/components/ui';
import { formatDateTime, humanize, shortId } from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';
import { MetadataEditor } from './MetadataEditor';

const CANCELABLE: ReadonlyArray<PaymentIntent['status']> = ['requires_confirmation', 'processing'];

export function PaymentIntentDetailPage() {
  const { intentId = '' } = useParams();
  const queryClient = useQueryClient();
  const notify = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const intent = useQuery({
    queryKey: queryKeys.paymentIntents.detail(intentId),
    queryFn: () => paymentIntentsApi.get(intentId),
  });

  const onUpdated = (updated: PaymentIntent) => {
    queryClient.setQueryData(queryKeys.paymentIntents.detail(intentId), updated);
    return queryClient.invalidateQueries({ queryKey: queryKeys.paymentIntents.all, exact: false, refetchType: 'none' });
  };

  const cancel = useMutation({
    mutationFn: () => paymentIntentsApi.cancel(intentId),
    onSuccess: (updated) => {
      setConfirmCancel(false);
      notify('Payment intent canceled');
      return onUpdated(updated);
    },
    onError: (error) => {
      setConfirmCancel(false);
      notify(errorMessage(error), 'error');
      return queryClient.invalidateQueries({ queryKey: queryKeys.paymentIntents.detail(intentId) });
    },
  });

  const saveMetadata = useMutation({
    mutationFn: (metadata: Record<string, string>) => paymentIntentsApi.update(intentId, { metadata }),
    onSuccess: (updated) => {
      notify('Metadata saved');
      return onUpdated(updated);
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  if (intent.isPending) return <Spinner />;
  if (intent.isError) return <ErrorAlert error={intent.error} title="Could not load payment intent" />;
  const pi = intent.data;
  const cancelable = CANCELABLE.includes(pi.status);

  return (
    <>
      <PageHeader
        title={`Payment intent ${shortId(pi.id)}`}
        subtitle={<>Created {formatDateTime(pi.created_at)}</>}
        actions={
          <>
            <StatusBadge status={pi.status} />
            {cancelable && (
              <Button variant="danger" onClick={() => setConfirmCancel(true)}>
                Cancel intent
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card title="Payment">
            <DetailList
              items={[
                ['Amount', <Money key="a" cents={pi.amount_cents} currency={pi.currency} />],
                ['Quantity', pi.quantity],
                ['Method', humanize(pi.payment_method)],
                ['Installments', pi.payment_method === 'credit_card' ? `${pi.installments}x` : '—'],
                [
                  'Product',
                  <Link key="p" className="link" to={`/products/${pi.product_id}`}>
                    {shortId(pi.product_id)}
                  </Link>,
                ],
                [
                  'Sale',
                  pi.sale_id ? (
                    <Link key="s" className="link" to={`/sales/${pi.sale_id}`}>
                      {shortId(pi.sale_id)}
                    </Link>
                  ) : (
                    '—'
                  ),
                ],
                ['Gateway order', pi.gateway_order_id ?? '—'],
                ['Gateway charge', pi.gateway_charge_id ?? '—'],
                ['Failure reason', pi.failure_reason ?? '—'],
                ['Updated', formatDateTime(pi.updated_at)],
              ]}
            />
          </Card>
          {pi.pix && (
            <Card title="Pix">
              <DetailList
                items={[
                  ['Expires at', formatDateTime(pi.pix.expires_at)],
                  [
                    'QR code',
                    <a key="q" className="link" href={pi.pix.qr_code_url} target="_blank" rel="noreferrer">
                      Open QR code
                    </a>,
                  ],
                ]}
              />
              <p className="mt-3 break-all rounded bg-slate-50 p-2 font-mono text-xs">{pi.pix.qr_code}</p>
            </Card>
          )}
          <Card title="Customer">
            <DetailList
              items={[
                ['Name', pi.customer.name],
                ['Email', pi.customer.email],
                ['Document', pi.customer.document],
                ['Phone', pi.customer.phone ?? '—'],
              ]}
            />
          </Card>
        </div>
        <Card title="Metadata" className="h-fit">
          <MetadataEditor key={pi.updated_at} metadata={pi.metadata} saving={saveMetadata.isPending} onSave={saveMetadata.mutate} />
        </Card>
      </div>

      <Modal title="Cancel payment intent?" open={confirmCancel} onClose={() => setConfirmCancel(false)}>
        <p className="text-sm text-slate-600">The customer will no longer be able to complete this payment.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmCancel(false)}>
            Keep it
          </Button>
          <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
            Cancel intent
          </Button>
        </div>
      </Modal>
    </>
  );
}
