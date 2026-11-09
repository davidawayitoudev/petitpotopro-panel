import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ClientPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  firstItem: number;
  lastItem: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
}

const ClientPagination = ({
  page,
  totalPages,
  total,
  firstItem,
  lastItem,
  itemLabel,
  onPageChange,
}: ClientPaginationProps) => {
  const firstVisiblePage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) => firstVisiblePage + index,
  );

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-gray-500">
        Affichage <span className="font-medium">{firstItem}</span> à{' '}
        <span className="font-medium">{lastItem}</span> sur{' '}
        <span className="font-medium">{total}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Page précédente"
          onClick={() => onPageChange(Math.max(page - 1, 1))}
          disabled={page === 1}
          className="rounded-lg border border-gray-200 p-2 text-gray-500 transition-colors hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((pageNumber) => (
          <button
            type="button"
            key={pageNumber}
            aria-current={page === pageNumber ? 'page' : undefined}
            onClick={() => onPageChange(pageNumber)}
            className={`h-8 w-8 rounded-lg text-sm font-medium transition-colors ${
              page === pageNumber
                ? 'bg-[hsl(var(--primary))] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          aria-label="Page suivante"
          onClick={() => onPageChange(Math.min(page + 1, totalPages))}
          disabled={page === totalPages}
          className="rounded-lg border border-gray-200 p-2 text-gray-500 transition-colors hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] disabled:opacity-50"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default ClientPagination;
