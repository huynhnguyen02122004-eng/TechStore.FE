import { useEffect, useState } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import { useStaffAccess } from '../../../../shared/auth/useStaffAccess';
import type { ProductResponse, ProductStatusFilter } from '../../../../shared/api/dto/catalog.dto';
import { getApiError } from '../../../../shared/api/apiError';
import { useAdminProducts } from './hooks/useAdminProducts';
import { useProductStatusMutation } from './hooks/useProductMutations';
import { ProductTable } from './components/ProductTable';
import { ProductFormDialog } from './components/ProductFormDialog';
import { ProductVariantManager } from './components/ProductVariantManager';
import { ProductStatusDialog } from './components/ProductStatusDialog';

export function ProductManagement() {
  const { canManage } = useStaffAccess();
  const [pageIndex, setPageIndex] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [formTarget, setFormTarget] = useState<{ product: ProductResponse | null } | null>(null);
  const [statusTarget, setStatusTarget] = useState<ProductResponse | null>(null);
  const [variantTarget, setVariantTarget] = useState<ProductResponse | null>(null);
  const { productsQuery, resourcesQuery } = useAdminProducts({ pageIndex, searchTerm, statusFilter });
  const categories = resourcesQuery.data?.categories ?? [];
  const brands = resourcesQuery.data?.brands ?? [];
  const resourcesLoaded = resourcesQuery.isSuccess || resourcesQuery.isError;
  const resourcesError = resourcesQuery.error ? `Không thể tải danh mục và thương hiệu cho biểu mẫu. ${getApiError(resourcesQuery.error)}` : null;
  const listError = error ?? (productsQuery.error ? getApiError(productsQuery.error) : null);
  const resetFilters = () => { setSearch(''); setSearchTerm(''); setStatusFilter('ALL'); setPageIndex(1); };
  const statusMutation = useProductStatusMutation((nextStatus) => {
    resetFilters();
    setStatusTarget(null);
    setError(null);
    setNotice(nextStatus === 'INACTIVE' ? 'Đã chuyển sản phẩm sang ngừng kinh doanh.' : 'Đã kích hoạt lại sản phẩm.');
  }, (mutationError) => setError(getApiError(mutationError)));
  const openCreateForm = () => setFormTarget({ product: null });
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);
  useEffect(() => {
    const timeout = window.setTimeout(() => { setPageIndex(1); setSearchTerm(search.trim()); }, 250);
    return () => window.clearTimeout(timeout);
  }, [search]);

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-6 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị hệ thống</p>
            <h1 className="mt-1 text-2xl font-extrabold">{canManage ? 'Quản lý sản phẩm' : 'Tra cứu sản phẩm'}</h1>
            <p className="mt-1 text-sm text-slate-500">Quản lý thông tin cơ bản và trạng thái kinh doanh của sản phẩm.</p>
          </div>
          {canManage && <button type="button" onClick={openCreateForm} disabled={!resourcesLoaded || categories.length === 0 || brands.length === 0} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
            <Plus className="h-4 w-4" />
            Thêm sản phẩm
          </button>}
        </div>

        {listError && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{listError}</span>
          </div>
        )}
        {resourcesError && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{resourcesError}</span>
          </div>
        )}
        {notice && <p role="status" aria-live="polite" className="fixed right-4 top-4 z-[80] max-w-[calc(100vw-2rem)] rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-lg sm:right-6 sm:top-6">{notice}</p>}

        <ProductTable products={productsQuery.data?.items ?? []} categories={categories} brands={brands}
          canManage={canManage} totalCount={productsQuery.data?.totalCount ?? 0}
          totalPages={productsQuery.data?.totalPages ?? 1} pageIndex={pageIndex} setPageIndex={setPageIndex}
          search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter}
          isLoadingProducts={productsQuery.isPending} listError={listError} statusMutation={statusMutation}
          openVariantManager={setVariantTarget} openEditForm={(product) => setFormTarget({ product })}
          onStatusTarget={(product) => { statusMutation.reset(); setStatusTarget(product); setError(null); setNotice(null); }} />
      </div>
      {canManage && formTarget && <ProductFormDialog product={formTarget.product} categories={categories} brands={brands}
        onClose={() => setFormTarget(null)} onStart={() => { setError(null); setNotice(null); }}
        onSaved={(message) => { setFormTarget(null); setError(null); setNotice(message); resetFilters(); }} onRefreshError={setError} />}
      {canManage && variantTarget && <ProductVariantManager key={variantTarget.id} product={variantTarget} onClose={() => setVariantTarget(null)} onNotice={setNotice} />}
      {canManage && statusTarget && <ProductStatusDialog statusTarget={statusTarget} statusMutation={statusMutation} onClose={() => setStatusTarget(null)} />}
    </main>
  );
}
