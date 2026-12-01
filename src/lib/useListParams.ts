import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

export const PER_PAGE = 20;

/**
 * Keeps page + an optional filter in the URL (?page=2&status=pending) so lists are shareable
 * and survive reloads. Changing the filter resets to page 1.
 */
export function useListParams<F extends string>(filterKey: string, allowed: readonly F[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageRaw = Number(searchParams.get('page'));
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const filterRaw = searchParams.get(filterKey);
  const filter = allowed.find((value) => value === filterRaw);

  const setPage = useCallback(
    (next: number) =>
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        params.set('page', String(next));
        return params;
      }),
    [setSearchParams],
  );

  const setFilter = useCallback(
    (next: F | undefined) =>
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        if (next) params.set(filterKey, next);
        else params.delete(filterKey);
        params.delete('page');
        return params;
      }),
    [filterKey, setSearchParams],
  );

  return { page, perPage: PER_PAGE, filter, setPage, setFilter };
}
