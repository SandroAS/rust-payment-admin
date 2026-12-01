import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { errorMessage, productsApi } from '@/api';
import type { Product } from '@/api';
import { CopyButton } from '@/components/CopyButton';
import { FilterSelect } from '@/components/FilterSelect';
import { Money } from '@/components/Money';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/useToast';
import { Button, Card, EmptyState, ErrorAlert, Modal, PageHeader, Spinner } from '@/components/ui';
import { checkoutLink } from '@/config';
import { queryKeys } from '@/lib/queryKeys';
import { useListParams } from '@/lib/useListParams';

const ACTIVE_FILTERS = ['active', 'inactive'] as const;

export function ProductsListPage() {
  const { page, perPage, filter, setPage, setFilter } = useListParams('filter', ACTIVE_FILTERS);
  const params = { page, per_page: perPage, active: filter === undefined ? undefined : filter === 'active' };
  const products = useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: () => productsApi.list(params),
    placeholderData: keepPreviousData,
  });

  const queryClient = useQueryClient();
  const notify = useToast();
  const [toArchive, setToArchive] = useState<Product | null>(null);
  const archive = useMutation({
    mutationFn: (product: Product) => productsApi.archive(product.id),
    onSuccess: (_data, product) => {
      notify(`"${product.name}" archived`);
      setToArchive(null);
      return queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="What you sell. Each active product has a public checkout link."
        actions={
          <Link to="/products/new" className="btn btn-primary">
            New product
          </Link>
        }
      />
      <Card actions={<FilterSelect label="Status" value={filter} options={ACTIVE_FILTERS} onChange={setFilter} />}>
        {products.isPending ? (
          <Spinner />
        ) : products.isError ? (
          <ErrorAlert error={products.error} />
        ) : products.data.data.length === 0 ? (
          <EmptyState>No products yet.</EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Checkout link</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.data.data.map((product) => {
                    const link = checkoutLink(product.id);
                    return (
                      <tr key={product.id}>
                        <td className="font-medium">
                          <Link className="link" to={`/products/${product.id}`}>
                            {product.name}
                          </Link>
                        </td>
                        <td>
                          <Money cents={product.price_cents} currency={product.currency} />
                        </td>
                        <td>
                          <StatusBadge status={product.active ? 'active' : 'inactive'} />
                        </td>
                        <td>
                          <a className="link text-xs" href={link} target="_blank" rel="noreferrer">
                            {link}
                          </a>
                          <CopyButton value={link} />
                        </td>
                        <td className="text-right">
                          <Link className="btn btn-ghost" to={`/products/${product.id}`}>
                            Edit
                          </Link>
                          <Button variant="ghost" className="text-rose-700 hover:bg-rose-50" onClick={() => setToArchive(product)}>
                            Archive
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} perPage={perPage} total={products.data.total} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal title="Archive product?" open={toArchive !== null} onClose={() => setToArchive(null)}>
        <p className="text-sm text-slate-600">
          <strong>{toArchive?.name}</strong> will disappear from your lists and from the public checkout. Existing
          sales keep their snapshot.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setToArchive(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={archive.isPending} onClick={() => toArchive && archive.mutate(toArchive)}>
            Archive
          </Button>
        </div>
      </Modal>
    </>
  );
}
