import { Check, X } from "lucide-react";
import type { ShippingAddress } from '../../../../shared/api/endpoints/checkoutApi';

interface Props {
  isDeleting: boolean;
  setDeleteTarget: (value: ShippingAddress | null) => void;
  deleteTarget: ShippingAddress;
  fullAddress: (address: ShippingAddress) => string;
  deleteAddress: () => Promise<void>;
}

export function AddressDeleteDialog({
  isDeleting,
  setDeleteTarget,
  deleteTarget,
  fullAddress,
  deleteAddress,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isDeleting) setDeleteTarget(null);
    }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="delete-address-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="delete-address-title" className="text-lg font-bold">Xóa địa chỉ này?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{deleteTarget.recipientName} · {fullAddress(deleteTarget)}</p>
          </div>
          <button type="button" onClick={() => setDeleteTarget(null)} disabled={isDeleting} aria-label="Đóng" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => setDeleteTarget(null)} disabled={isDeleting} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Giữ lại
          </button>
          <button type="button" onClick={deleteAddress} disabled={isDeleting} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">
            {isDeleting ? 'Đang xóa...' : 'Xóa địa chỉ'}
            {!isDeleting && <Check className="h-4 w-4" />}
          </button>
        </div>
      </section>
    </div>
  );
}
