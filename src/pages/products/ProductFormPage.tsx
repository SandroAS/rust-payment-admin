import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router';
import { errorMessage, productsApi } from '@/api';
import { CopyButton } from '@/components/CopyButton';
import { useToast } from '@/components/useToast';
import { Card, ErrorAlert, PageHeader, Spinner } from '@/components/ui';
import { checkoutLink } from '@/config';
import { queryKeys } from '@/lib/queryKeys';
import { ProductForm } from './ProductForm';
import { emptyProductForm, formToProductInput, productToForm } from './productSchema';
import type { ProductFormValues } from './productSchema';

export function NewProductPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const notify = useToast();
  const create = useMutation({
    mutationFn: (values: ProductFormValues) => productsApi.create(formToProductInput(values)),
    onSuccess: async (product) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      notify(`"${product.name}" created`);
      navigate(`/products/${product.id}`);
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  return (
    <>
      <PageHeader title="New product" />
      <Card className="max-w-2xl">
        <ProductForm
          defaultValues={emptyProductForm}
          submitLabel="Create product"
          onSubmit={(values) => create.mutateAsync(values).catch(() => undefined)}
          onCancel={() => navigate('/products')}
        />
      </Card>
    </>
  );
}

export function EditProductPage() {
  const { productId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const notify = useToast();
  const product = useQuery({ queryKey: queryKeys.products.detail(productId), queryFn: () => productsApi.get(productId) });

  const update = useMutation({
    mutationFn: (values: ProductFormValues) => {
      const { name, description, price_cents, active } = formToProductInput(values);
      return productsApi.update(productId, { name, description, price_cents, active });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.products.detail(productId), updated);
      notify('Product saved');
      return queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  if (product.isPending) return <Spinner />;
  if (product.isError) return <ErrorAlert error={product.error} title="Could not load product" />;

  const link = checkoutLink(product.data.id);
  return (
    <>
      <PageHeader title={product.data.name} subtitle="Edit product" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <ProductForm
            key={product.data.updated_at}
            defaultValues={productToForm(product.data)}
            submitLabel="Save changes"
            onSubmit={(values) => update.mutateAsync(values).catch(() => undefined)}
            onCancel={() => navigate('/products')}
          />
        </Card>
        <Card title="Checkout link">
          <p className="break-all text-sm">
            <a className="link" href={link} target="_blank" rel="noreferrer">
              {link}
            </a>
          </p>
          <CopyButton value={link} label="Copy link" />
          {!product.data.active && (
            <p className="mt-2 text-xs text-amber-700">Inactive products are not available on the checkout.</p>
          )}
        </Card>
      </div>
    </>
  );
}
