import { Trash2 } from 'lucide-react';
import type { VariantSpecificationResponse } from '../../../../../shared/api/endpoints/catalogApi';

interface Props {
  deleteTarget: VariantSpecificationResponse;
  setDeleteTarget: (value: VariantSpecificationResponse | null) => void;
  deleteMutation: { isPending: boolean; mutate: (target: VariantSpecificationResponse) => void };
}

export function SpecificationDeleteDialog({
  deleteTarget,
  setDeleteTarget,
  deleteMutation,
}: Props) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
      <section role="alertdialog" aria-modal="true" aria-labelledby="delete-spec-title" aria-describedby="delete-spec-description" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600"><Trash2 className="h-5 w-5" aria-hidden="true" /></span>
          <div><h2 id="delete-spec-title" className="font-bold text-slate-900">Xóa thông số</h2><p id="delete-spec-description" className="mt-1 text-sm text-slate-600">Xóa vĩnh viễn thông số “{deleteTarget.specName}” này?</p></div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleteMutation.isPending} className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Hủy</button>
          <button type="button" onClick={() => deleteMutation.mutate(deleteTarget)} disabled={deleteMutation.isPending} className="h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{deleteMutation.isPending ? 'Đang xóa…' : 'Xóa vĩnh viễn'}</button>
        </div>
      </section>
    </div>
  );
}
