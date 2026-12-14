import type { Dispatch, SetStateAction } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Image as ImageIcon, Package, Pencil, Search, Settings2 } from 'lucide-react';
import type { ProductResponse, ProductStatusFilter, CategoryResponse, BrandResponse } from '../../../../../shared/api/dto/catalog.dto';
import { formatWarranty } from '../productForm';

interface Props {
  products: ProductResponse[];
  categories: CategoryResponse[];
  brands: BrandResponse[];
  canManage: boolean;
  totalCount: number;
  totalPages: number;
  pageIndex: number;
  setPageIndex: Dispatch<SetStateAction<number>>;
  search: string;
  setSearch: (value: string) => void;
  statusFilter: ProductStatusFilter;
  setStatusFilter: (value: ProductStatusFilter) => void;
  isLoadingProducts: boolean;
  listError: string | null;
  statusMutation: { isPending: boolean; variables?: { productId: string } };
  openVariantManager: (product: ProductResponse) => void;
  openEditForm: (product: ProductResponse) => void;
  onStatusTarget: (product: ProductResponse) => void;
}

export function ProductTable({
  products, categories, brands, canManage, totalCount, totalPages,
  pageIndex, setPageIndex, search, setSearch, statusFilter, setStatusFilter,
  isLoadingProducts, listError, statusMutation,
  openVariantManager, openEditForm, onStatusTarget,
}: Props) {
  const getProductCategory = (product: ProductResponse) => product.categoryName || categories.find((item) => item.id === product.categoryId)?.name || '—';
  const getProductBrand = (product: ProductResponse) => product.brandName || brands.find((item) => item.id === product.brandId)?.name || '—';
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold">Danh sách sản phẩm</h2>
            <p className="mt-0.5 text-xs text-slate-500">{totalCount} sản phẩm</p>
          </div>
        </div>
        <label className="relative block w-full sm:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm tên, danh mục, thương hiệu..."
            aria-label="Tìm sản phẩm"
            className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-slate-100 px-4 py-3 sm:px-5" role="group" aria-label="Lọc sản phẩm theo trạng thái">
        {([
          ['ALL', 'Tất cả sản phẩm'],
          ['ACTIVE', 'Đang kinh doanh'],
          ['INACTIVE', 'Ngừng kinh doanh'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={statusFilter === value}
            onClick={() => { setStatusFilter(value); setPageIndex(1); }}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold transition ${statusFilter === value ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoadingProducts ? (
        <div className="space-y-3 p-5" aria-label="Đang tải sản phẩm">
          {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 font-semibold">{listError ? 'Chưa thể tải sản phẩm' : 'Không tìm thấy sản phẩm'}</h3>
          <p className="mt-1 text-sm text-slate-500">{listError ? 'Kiểm tra kết nối hoặc quyền quản trị rồi thử lại.' : 'Thử từ khóa khác hoặc thêm sản phẩm mới.'}</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3">Sản phẩm</th>
                  <th scope="col" className="px-5 py-3">Danh mục</th>
                  <th scope="col" className="px-5 py-3">Thương hiệu</th>
                  <th scope="col" className="px-5 py-3">Bảo hành</th>
                  <th scope="col" className="px-5 py-3">Trạng thái</th>
                  {canManage && <th scope="col" className="px-5 py-3 text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const isActive = product.status?.toUpperCase() !== 'INACTIVE';
                  const image = product.primaryImageUrl || product.imageUrl;
                  return (
                    <tr key={product.id} className="transition hover:bg-blue-50/40">
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                            {image
                              ? <img src={image} alt="" className="h-full w-full object-contain p-1" />
                              : <ImageIcon className="h-5 w-5 text-slate-400" />}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{product.name}</p>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">{product.slug || product.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-600">{getProductCategory(product)}</td>
                      <td className="px-5 py-3.5 text-sm text-slate-600">{getProductBrand(product)}</td>
                      <td className="px-5 py-3.5 text-sm text-slate-600">{formatWarranty(product.warrantyMonths)}</td>
                      <td className="px-5 py-3.5">
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                          {isActive ? 'Đang kinh doanh' : 'Ngừng kinh doanh'}
                        </span>
                      </td>
                      {canManage && <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => openVariantManager(product)} aria-label={`Quản lý biến thể ${product.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">
                            <Settings2 className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => openEditForm(product)} aria-label={`Sửa ${product.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onStatusTarget(product)}
                            disabled={statusMutation.isPending}
                            aria-label={`${isActive ? 'Ẩn' : 'Kích hoạt'} sản phẩm ${product.name}`}
                            className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${isActive ? 'border-red-200 text-red-700 hover:bg-red-50' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'}`}
                          >
                            {statusMutation.isPending && statusMutation.variables?.productId === product.id
                              ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" role="status" aria-label="Đang cập nhật trạng thái" />
                              : isActive ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                            {isActive ? 'Ngừng kinh doanh' : 'Mở bán lại'}
                          </button>
                        </div>
                      </td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">Trang {pageIndex} / {totalPages} · {totalCount} sản phẩm</p>
            <div className="flex gap-2">
              <button type="button" disabled={pageIndex <= 1} onClick={() => setPageIndex((page) => page - 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" />
                Trước
              </button>
              <button type="button" disabled={pageIndex >= totalPages} onClick={() => setPageIndex((page) => page + 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
                Sau
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
