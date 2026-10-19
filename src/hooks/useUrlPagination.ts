import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PaginationQuery } from '@/data/models/Pagination';

const PAGE_SIZES = [20, 50, 100] as const;

export const useUrlPagination = (scope = 'default') => {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageKey = `page_${scope}`;
  const limitKey = `limit_${scope}`;
  const requestedPage = Number(searchParams.get(pageKey) ?? 1);
  const requestedLimit = Number(searchParams.get(limitKey) ?? PAGE_SIZES[0]);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = PAGE_SIZES.includes(requestedLimit as (typeof PAGE_SIZES)[number])
    ? requestedLimit
    : PAGE_SIZES[0];

  const updatePagination = useCallback((next: { page?: number; limit?: number }) => {
    setSearchParams((currentParams) => {
      const params = new URLSearchParams(currentParams);
      if (next.limit !== undefined) params.set(limitKey, String(next.limit));
      if (next.page !== undefined) params.set(pageKey, String(next.page));
      return params;
    });
  }, [limitKey, pageKey, setSearchParams]);

  const resetPage = useCallback(() => updatePagination({ page: 1 }), [updatePagination]);

  const query: PaginationQuery = { page, limit };

  return {
    page,
    limit,
    query,
    setPage: useCallback((nextPage: number) => updatePagination({ page: nextPage }), [updatePagination]),
    setLimit: useCallback((nextLimit: number) => updatePagination({ limit: nextLimit, page: 1 }), [updatePagination]),
    resetPage,
  };
};
