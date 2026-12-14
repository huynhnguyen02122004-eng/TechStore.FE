import { SlidersHorizontal } from 'lucide-react';
import type { BrandResponse } from '../../../../shared/api/endpoints/catalogApi';
import type { CategoryNode } from '../categoryTree';
import { CategoryTreePicker } from '../CategoryTreeDropdown';

interface Props {
  activeFilterCount: number;
  clearFilters: () => void;
  isLoadingFilters: boolean;
  categoryTreeError: unknown;
  retryCategories: () => void;
  categoryId: string;
  selectCategory: (category?: CategoryNode) => void;
  categories: CategoryNode[];
  brands: BrandResponse[];
  brandId: string;
  updateParams: (updates: Record<string, string | null>, resetPage?: boolean) => void;
}

export function CatalogFilters({
  activeFilterCount,
  clearFilters,
  isLoadingFilters,
  categoryTreeError,
  retryCategories,
  categoryId,
  selectCategory,
  categories,
  brands,
  brandId,
  updateParams,
}: Props) {
  return (
    <aside className="self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <SlidersHorizontal className="w-4 h-4 text-blue-600" />
          Bộ lọc
          {activeFilterCount > 0 && (
            <span className="flex min-w-5 h-5 items-center justify-center rounded-full bg-blue-100 px-1.5 text-[11px] text-blue-700">
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button type="button" onClick={clearFilters} className="text-xs text-slate-500 transition hover:text-blue-700">
            Xóa hết
          </button>
        )}
      </div>
    
      {isLoadingFilters ? (
        <div className="space-y-3" aria-label="Đang tải bộ lọc">
          {[1, 2, 3, 4].map((item) => <div key={item} className="h-8 animate-pulse rounded-lg bg-slate-100" />)}
        </div>
      ) : (
        <>
          <fieldset className="border-b border-slate-100 pb-5">
            <legend className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Danh mục</legend>
            <div className="max-h-[28rem] space-y-1 overflow-y-auto pr-1">
              {categoryTreeError ? (
                <button type="button" onClick={retryCategories} className="min-h-10 text-left text-sm font-medium text-blue-700 underline">
                  Không thể tải danh mục · Thử lại
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    aria-pressed={!categoryId}
                    onClick={() => selectCategory()}
                    className={`min-h-10 w-full rounded-lg px-3 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      !categoryId ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Tất cả sản phẩm
                  </button>
                  <CategoryTreePicker
                    key={categoryId}
                    categories={categories}
                    selectedId={categoryId}
                    onSelect={(category) => selectCategory(category)}
                    idPrefix="sidebar-category-tree"
                  />
                </>
              )}
            </div>
          </fieldset>
    
          <fieldset className="pt-5">
            <legend className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Thương hiệu</legend>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {brands.map((brand) => (
                <label key={brand.id} className="flex cursor-pointer items-center gap-3 py-1 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={brandId === brand.id}
                    onChange={() => updateParams({ brandId: brandId === brand.id ? null : brand.id })}
                    className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                  />
                  {brand.name}
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
    </aside>
  );
}
