import { z } from 'zod';
import type { CreateProductInput, Product } from '@/api';
import { centsToInput, parseBrlToCents } from '@/lib/money';

/** The form keeps the price as the BRL text the merchant typed; it becomes cents only on submit. */
export const productFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200, 'Name is too long'),
  description: z.string().trim().max(2000, 'Description is too long'),
  price: z
    .string()
    .trim()
    .min(1, 'Price is required')
    .refine((value) => parseBrlToCents(value) !== null, 'Enter a valid amount, e.g. 199,90')
    .refine((value) => (parseBrlToCents(value) ?? 0) > 0, 'Price must be greater than zero'),
  active: z.boolean(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const emptyProductForm: ProductFormValues = { name: '', description: '', price: '', active: true };

export function productToForm(product: Product): ProductFormValues {
  return {
    name: product.name,
    description: product.description ?? '',
    price: centsToInput(product.price_cents),
    active: product.active,
  };
}

/** Validated form values -> API payload (price in integer cents, empty description -> null). */
export function formToProductInput(values: ProductFormValues): Required<Omit<CreateProductInput, 'currency'>> & {
  currency: 'BRL';
} {
  const cents = parseBrlToCents(values.price);
  if (cents === null) throw new Error('Invalid price');
  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
    price_cents: cents,
    currency: 'BRL',
    active: values.active,
  };
}
