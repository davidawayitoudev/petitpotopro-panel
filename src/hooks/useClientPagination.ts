import { useCallback, useEffect, useMemo, useState } from 'react';

export const CLIENT_PAGE_SIZE = 10;

export const useClientPagination = <T,>(items: T[], resetKey: string) => {
  const [page, setPage] = useState(1);
  const totalPages = Math.ceil(items.length / CLIENT_PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, Math.max(totalPages, 1)));
  }, [totalPages]);

  const paginatedItems = useMemo(
    () => items.slice((page - 1) * CLIENT_PAGE_SIZE, page * CLIENT_PAGE_SIZE),
    [items, page],
  );

  return {
    page,
    setPage,
    resetPage: useCallback(() => setPage(1), []),
    pageSize: CLIENT_PAGE_SIZE,
    total: items.length,
    totalPages,
    firstItem: items.length === 0 ? 0 : (page - 1) * CLIENT_PAGE_SIZE + 1,
    lastItem: Math.min(page * CLIENT_PAGE_SIZE, items.length),
    paginatedItems,
  };
};
