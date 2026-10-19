import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ServerPaginationProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

const ServerPagination = ({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
}: ServerPaginationProps) => {
  const pageCount = Math.max(totalPages, Math.ceil(total / limit));
  const firstItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const lastItem = Math.min(page * limit, total);
  const pages = Array.from({ length: Math.min(pageCount, 5) }, (_, index) => {
    const firstVisiblePage = Math.max(1, Math.min(page - 2, pageCount - 4));
    return firstVisiblePage + index;
  });

  return (
    <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        {firstItem}–{lastItem} sur {total}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Par page
          <select
            aria-label="Nombre d’éléments par page"
            className="rounded-md border bg-background px-2 py-1 text-sm text-foreground"
            value={limit}
            onChange={(event) => onLimitChange(Number(event.target.value))}
          >
            {[20, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>
        <button
          type="button"
          aria-label="Page précédente"
          className="inline-flex h-8 items-center gap-1 rounded-md border px-2 text-sm disabled:opacity-50"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" /> Précédent
        </button>
        {pages.map((pageNumber) => (
          <button
            type="button"
            key={pageNumber}
            aria-current={pageNumber === page ? 'page' : undefined}
            className={`h-8 min-w-8 rounded-md border px-2 text-sm ${
              pageNumber === page ? 'border-primary bg-primary text-primary-foreground' : ''
            }`}
            onClick={() => onPageChange(pageNumber)}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          aria-label="Page suivante"
          className="inline-flex h-8 items-center gap-1 rounded-md border px-2 text-sm disabled:opacity-50"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Suivant <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default ServerPagination;
