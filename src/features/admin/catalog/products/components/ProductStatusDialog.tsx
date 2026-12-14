import { X } from 'lucide-react';
import type { ProductResponse, ProductStatus } from '../../../../../shared/api/dto/catalog.dto';
import { getApiError } from '../../../../../shared/api/apiError';

export function ProductStatusDialog({ statusTarget, statusMutation, onClose }: {
  statusTarget: ProductResponse;
  statusMutation: {
    isPending: boolean;
    isError: boolean;
    error: unknown;
    mutate: (variables: { productId: string; nextStatus: ProductStatus }) => void;
  };
  onClose: () => void;
}) {
  const isStatusTargetActive = statusTarget.status?.toUpperCase() !== 'INACTIVE';
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !statusMutation.isPending) onClose();
    }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="product-status-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="product-status-title" className="text-lg font-bold">{isStatusTargetActive ? 'Ngừng kinh doanh sản phẩm?' : 'Kích hoạt lại sản phẩm?'}</h2>
            <p className="mt-2 text-sm font-semibold text-slate-700">{statusTarget.name}</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">{isStatusTargetActive
              ? 'Xác nhận chuyển sản phẩm sang ngừng kinh doanh? Sản phẩm sẽ được ẩn khỏi cửa hàng. Bạn vẫn có thể xem và kích hoạt lại trong trang quản lý.'
              : 'Xác nhận kích hoạt lại sản phẩm? Sản phẩm sẽ hiển thị trên cửa hàng khi thương hiệu và toàn bộ nhánh danh mục cũng đang hoạt động.'}</p>
          </div>
          <button type="button" onClick={() => onClose()} disabled={statusMutation.isPending} aria-label="Đóng" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        {statusMutation.isError && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{getApiError(statusMutation.error)}</p>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => onClose()} disabled={statusMutation.isPending} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Hủy
          </button>
          <button
            type="button"
            onClick={() => statusMutation.mutate({ productId: statusTarget.id, nextStatus: isStatusTargetActive ? 'INACTIVE' : 'ACTIVE' })}
            disabled={statusMutation.isPending}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white disabled:opacity-60 ${isStatusTargetActive ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
          >
            {statusMutation.isPending
              ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Đang cập nhật...</>
              : isStatusTargetActive ? 'Xác nhận ẩn' : 'Kích hoạt lại'}
          </button>
        </div>
      </section>
    </div>
  );
}
