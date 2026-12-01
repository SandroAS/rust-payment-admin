import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router';
import { errorMessage, refundRequestsApi, salesApi } from '@/api';
import type { Sale } from '@/api';
import { Field } from '@/components/Field';
import { Money } from '@/components/Money';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/useToast';
import { Button, Card, DetailList, ErrorAlert, PageHeader, Spinner } from '@/components/ui';
import { formatDateTime, humanize, shortId } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { queryKeys } from '@/lib/queryKeys';
import { refundRequestSchema, toRefundRequestInput } from './refundRequestSchema';
import type { RefundRequestFormValues } from './refundRequestSchema';

function NotesForm({ sale }: { sale: Sale }) {
  const queryClient = useQueryClient();
  const notify = useToast();
  const { register, handleSubmit, formState } = useForm<{ notes: string }>({
    defaultValues: { notes: sale.notes ?? '' },
  });
  const save = useMutation({
    mutationFn: (notes: string) => salesApi.update(sale.id, { notes: notes.trim() || null }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.sales.detail(sale.id), updated);
      notify('Notes saved');
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  return (
    <form onSubmit={handleSubmit(({ notes }) => save.mutate(notes))} className="flex flex-col gap-3">
      <Field label="Internal notes">
        <textarea className="input min-h-24" {...register('notes')} />
      </Field>
      <div>
        <Button type="submit" variant="secondary" loading={save.isPending} disabled={!formState.isDirty}>
          Save notes
        </Button>
      </div>
    </form>
  );
}

function RequestRefundForm({ sale }: { sale: Sale }) {
  const remaining = sale.amount_cents - sale.refunded_cents;
  const schema = useMemo(() => refundRequestSchema(remaining), [remaining]);
  const queryClient = useQueryClient();
  const notify = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RefundRequestFormValues>({ resolver: zodResolver(schema), defaultValues: { amount: '', reason: '' } });

  const create = useMutation({
    mutationFn: (values: RefundRequestFormValues) => refundRequestsApi.create(toRefundRequestInput(sale.id, values)),
    onSuccess: (request) => {
      notify(`Refund request for ${formatMoney(request.amount_cents)} created`);
      reset();
      return queryClient.invalidateQueries({ queryKey: queryKeys.refundRequests.all });
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  if (remaining <= 0) return <p className="text-sm text-slate-500">This sale has been fully refunded.</p>;

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit((values) => create.mutate(values))} noValidate>
      <Field
        label="Amount (BRL)"
        error={errors.amount?.message}
        hint={`Leave empty to refund the full remaining ${formatMoney(remaining)}`}
      >
        <input className="input" inputMode="decimal" placeholder={formatMoney(remaining)} {...register('amount')} />
      </Field>
      <Field label="Reason" error={errors.reason?.message}>
        <textarea className="input min-h-20" {...register('reason')} />
      </Field>
      <div>
        <Button type="submit" loading={create.isPending}>
          Request refund
        </Button>
      </div>
      <p className="text-xs text-slate-500">
        The request goes to <Link className="link" to="/refund-requests?status=pending">refund requests</Link> for
        approval.
      </p>
    </form>
  );
}

export function SaleDetailPage() {
  const { saleId = '' } = useParams();
  const sale = useQuery({ queryKey: queryKeys.sales.detail(saleId), queryFn: () => salesApi.get(saleId) });

  if (sale.isPending) return <Spinner />;
  if (sale.isError) return <ErrorAlert error={sale.error} title="Could not load sale" />;
  const s = sale.data;

  return (
    <>
      <PageHeader
        title={`Sale ${shortId(s.id)}`}
        subtitle={<>Paid {formatDateTime(s.paid_at)}</>}
        actions={<StatusBadge status={s.status} />}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card title="Details">
            <DetailList
              items={[
                ['Product', s.product_name],
                ['Quantity', s.quantity],
                ['Amount', <Money key="a" cents={s.amount_cents} currency={s.currency} />],
                ['Refunded', <Money key="r" cents={s.refunded_cents} currency={s.currency} />],
                ['Payment method', humanize(s.payment_method)],
                [
                  'Payment intent',
                  <Link key="pi" className="link" to={`/payment-intents/${s.payment_intent_id}`}>
                    {shortId(s.payment_intent_id)}
                  </Link>,
                ],
                ['Gateway charge', <code key="c" className="text-xs">{s.gateway_charge_id}</code>],
                ['Created', formatDateTime(s.created_at)],
              ]}
            />
          </Card>
          <Card title="Customer">
            <DetailList
              items={[
                ['Name', s.customer.name],
                ['Email', s.customer.email],
                ['Document', s.customer.document],
                ['Phone', s.customer.phone ?? '—'],
              ]}
            />
          </Card>
          <Card title="Notes">
            <NotesForm key={s.updated_at} sale={s} />
          </Card>
        </div>
        <Card title="Request refund" className="h-fit">
          <RequestRefundForm sale={s} />
        </Card>
      </div>
    </>
  );
}
