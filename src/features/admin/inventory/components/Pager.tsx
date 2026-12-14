import { ChevronLeft, ChevronRight } from "lucide-react";

export const Pager = ({
  pageNumber,
  totalPages,
  totalCount,
  onChange,
}: {
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  onChange: (page: number) => void;
}) => (
  <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="text-xs text-slate-500">Trang {pageNumber} / {Math.max(1, totalPages)} · {totalCount} mục</p>
    <div className="flex gap-2">
      <button type="button" disabled={pageNumber <= 1} onClick={() => onChange(pageNumber - 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">
        <ChevronLeft className="h-4 w-4" /> Trước
      </button>
      <button type="button" disabled={pageNumber >= Math.max(1, totalPages)} onClick={() => onChange(pageNumber + 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">
        Sau <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  </div>
);
