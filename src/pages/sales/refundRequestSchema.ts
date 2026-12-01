import { z } from 'zod';
import type { CreateRefundRequestInput } from '@/api';
import { formatMoney, parseBrlToCents } from '@/lib/money';

/** Merchant refund request: amount is optional (empty = full remaining amount). */
export function refundRequestSchema(remainingCents: number) {
  return z.object({
    amount: z
      .string()
      .trim()
      .refine((value) => value === '' || parseBrlToCents(value) !== null, 'Enter a valid amount, e.g. 50,00')
      .refine((value) => value === '' || (parseBrlToCents(value) ?? 0) > 0, 'Amount must be greater than zero')
      .refine(
        (value) => value === '' || (parseBrlToCents(value) ?? 0) <= remainingCents,
        `Amount cannot exceed the refundable ${formatMoney(remainingCents)}`,
      ),
    reason: z.string().trim().min(1, 'Reason is required').max(500, 'Reason is too long'),
  });
}

export type RefundRequestFormValues = z.infer<ReturnType<typeof refundRequestSchema>>;

export function toRefundRequestInput(saleId: string, values: RefundRequestFormValues): CreateRefundRequestInput {
  const cents = values.amount.trim() === '' ? null : parseBrlToCents(values.amount);
  return cents === null
    ? { sale_id: saleId, reason: values.reason.trim() }
    : { sale_id: saleId, amount_cents: cents, reason: values.reason.trim() };
}
