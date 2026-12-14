import { Trash2, X } from 'lucide-react';
import type { BrandResponse } from '../../../../../shared/api/endpoints/catalogApi';

interface Props {
  deleteTarget: BrandResponse;
  isDeleting: boolean;
  setDeleteTarget: (value: BrandResponse | null) => void;
  deleteBrand: () => Promise<void>;
}

export function BrandDeleteDialog({
  deleteTarget,
  isDeleting,
  setDeleteTarget,
  deleteBrand,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isDeleting) setDeleteTarget(null);
    }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="delete-brand-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="delete-brand-title" className="text-lg font-bold">Xóa thương hiệu này?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{deleteTarget.name}</p>
            <p className="mt-2 text-xs leading-5 text-slate-500">Nếu thương hiệu đang được sản phẩm sử dụng, máy chủ có thể từ chối yêu cầu xóa.</p>
          </div>
          <button type="button" onClick={() => setDeleteTarget(null)} disabled={isDeleting} aria-label="Đóng" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => setDeleteTarget(null)} disabled={isDeleting} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Giữ lại
          </button>
          <button type="button" onClick={deleteBrand} disabled={isDeleting} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">
            {isDeleting ? 'Đang xóa...' : 'Xóa thương hiệu'}
            {!isDeleting && <Trash2 className="h-4 w-4" />}
          </button>
        </div>
      </section>
    </div>
  );
}
