import { PauseCircle, X } from 'lucide-react';
import type { CategoryResponse } from '../../../../../shared/api/endpoints/catalogApi';

interface Props {
  pauseTarget: CategoryResponse;
  isPausing: boolean;
  setPauseTarget: (value: CategoryResponse | null) => void;
  categories: CategoryResponse[];
  pauseCategory: () => Promise<void>;
}

export function CategoryPauseDialog({
  pauseTarget,
  isPausing,
  setPauseTarget,
  categories,
  pauseCategory,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isPausing) setPauseTarget(null);
    }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="pause-category-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="pause-category-title" className="text-lg font-bold">Tạm dừng hoạt động danh mục này?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{pauseTarget.name}</p>
            <p className="mt-2 text-sm text-slate-500">Danh mục vẫn được giữ trong quản trị. Bạn có thể chọn Đang hoạt động trong form sửa để bật lại.</p>
            {categories.some((category) => category.parentId === pauseTarget.id) && (
              <p className="mt-2 text-xs leading-5 text-amber-700">Các danh mục con và sản phẩm trong nhánh cũng sẽ không hiển thị trên cửa hàng. Trạng thái riêng của các mục con được giữ nguyên.</p>
            )}
          </div>
          <button type="button" onClick={() => setPauseTarget(null)} disabled={isPausing} aria-label="Đóng" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => setPauseTarget(null)} disabled={isPausing} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Hủy
          </button>
          <button
            type="button"
            onClick={pauseCategory}
            disabled={isPausing}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPausing ? 'Đang cập nhật...' : 'Tạm dừng hoạt động'}
            {!isPausing && <PauseCircle className="h-4 w-4" />}
          </button>
        </div>
      </section>
    </div>
  );
}
