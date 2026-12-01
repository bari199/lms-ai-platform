import { ChevronLeft, ChevronRight } from "lucide-react";

interface CoursePaginationProps {
  page: number;
  totalPages: number;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export default function CoursePagination({
  page,
  totalPages,
  loading,
  onPageChange,
}: CoursePaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Course pagination"
      className="mt-6 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1 || loading}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium sm:h-10 sm:gap-2 sm:px-4 sm:text-sm transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft size={16} />
        Previous
      </button>

      <span className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-semibold text-primary sm:px-4 sm:text-sm">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages || loading}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium sm:h-10 sm:gap-2 sm:px-4 sm:text-sm transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}
