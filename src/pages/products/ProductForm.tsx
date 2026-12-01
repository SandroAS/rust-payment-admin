import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui';
import { formatMoney, parseBrlToCents } from '@/lib/money';
import { productFormSchema } from './productSchema';
import type { ProductFormValues } from './productSchema';

interface ProductFormProps {
  defaultValues: ProductFormValues;
  submitLabel: string;
  onSubmit: (values: ProductFormValues) => Promise<unknown>;
  onCancel?: () => void;
}

export function ProductForm({ defaultValues, submitLabel, onSubmit, onCancel }: ProductFormProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({ resolver: zodResolver(productFormSchema), defaultValues });

  const price = useWatch({ control, name: 'price' });
  const previewCents = parseBrlToCents(price ?? '');

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Field label="Name" error={errors.name?.message}>
        <input className="input" {...register('name')} />
      </Field>
      <Field label="Description" error={errors.description?.message} hint="Optional, shown on the checkout page">
        <textarea className="input min-h-24" {...register('description')} />
      </Field>
      <Field
        label="Price (BRL)"
        error={errors.price?.message}
        hint={previewCents !== null && previewCents > 0 ? `Will be charged as ${formatMoney(previewCents)}` : 'e.g. 199,90'}
      >
        <input className="input" inputMode="decimal" placeholder="0,00" {...register('price')} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="h-4 w-4 accent-teal-700" {...register('active')} />
        Active (available on the public checkout)
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
