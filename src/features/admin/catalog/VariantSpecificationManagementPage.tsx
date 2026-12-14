import { SpecificationEditor } from './specifications/components/SpecificationEditor';
import { SpecificationDeleteDialog } from './specifications/components/SpecificationDeleteDialog';
import {
  PAGE_SIZE,
  productPageSize,
  type SpecificationForm,
  emptyForm,
  getErrorMessage,
  isConflict,
  isInactive,
} from './specifications/specificationHelpers';
import { useAuthSession } from '../../../shared/auth/useAuthSession';
import { getAuthSession } from '../../../shared/auth/authSession';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { useStaffAccess } from '../../../shared/auth/useStaffAccess';
import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Pencil, Search, Trash2, X } from 'lucide-react';
import {
  createAdminCatalogService,
  type ProductResponse,
  type VariantSpecificationResponse,
} from '../../../shared/api/endpoints/catalogApi';

export function VariantSpecificationManagementPage() {
  const { canManage } = useStaffAccess();
  const { accessToken, accountId, version } = useAuthSession();
  const token = accessToken || '';
  const queryClient = useQueryClient();
  const [productSearch, setProductSearch] = useState('');
  const [productTerm, setProductTerm] = useState('');
  const [productPage, setProductPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<ProductResponse | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [search, setSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<'specname' | 'specvalue'>('specname');
  const [isDescending, setIsDescending] = useState(false);
  const [form, setForm] = useState<SpecificationForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VariantSpecificationResponse | null>(null);

  const productsQuery = useQuery({
    queryKey: ['admin', 'specification-products', accountId, version, productTerm, productPage],
    queryFn: () => retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).getProducts({
      pageNumber: productPage,
      pageSize: productPageSize,
      searchTerm: productTerm || undefined,
      status: 'ALL',
    })),
  });

  const variantsQuery = useQuery({
    queryKey: ['admin', 'specification-variants', accountId, version, selectedProduct?.id],
    queryFn: () => retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).getVariants(selectedProduct!.id)),
    enabled: Boolean(selectedProduct),
  });

  useEffect(() => {
    if (!selectedVariantId && variantsQuery.data?.length) {
      setSelectedVariantId(variantsQuery.data[0].id);
    }
  }, [selectedVariantId, variantsQuery.data]);

  const specificationsQuery = useQuery({
    queryKey: ['admin', 'variant-specifications', accountId, version, selectedVariantId, page, searchTerm, sortBy, isDescending],
    queryFn: () => retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).listVariantSpecifications({
      variantId: selectedVariantId,
      pageNumber: page,
      pageSize: PAGE_SIZE,
      searchTerm,
      sortBy,
      isDescending,
    })),
    enabled: Boolean(selectedVariantId),
  });

  const refreshSpecifications = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'variant-specifications', accountId, version, selectedVariantId] });
  };

  const createMutation = useMutation({
    mutationFn: () => retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).createVariantSpecification(validToken, {
      variantId: selectedVariantId,
      specName: form.specName.trim(),
      specValue: form.specValue.trim(),
      unit: form.unit.trim() || null,
    })),
    onSuccess: async () => {
      if (getAuthSession().version !== version) return;
      setForm(emptyForm);
      setFormError(null);
      setPageError(null);
      setPage(1);
      await refreshSpecifications();
    },
    onError: (error) => setFormError(isConflict(error)
      ? 'Tên thông số đã tồn tại trên biến thể này.'
      : getErrorMessage(error)),
  });

  const updateMutation = useMutation({
    mutationFn: () => retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).updateVariantSpecification(validToken, editingId!, {
      specName: form.specName.trim(),
      specValue: form.specValue.trim(),
      unit: form.unit.trim() || null,
    })),
    onSuccess: async () => {
      if (getAuthSession().version !== version) return;
      setEditingId(null);
      setForm(emptyForm);
      setFormError(null);
      setPageError(null);
      await refreshSpecifications();
    },
    onError: (error) => setFormError(isConflict(error)
      ? 'Tên thông số đã tồn tại trên biến thể này.'
      : getErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (item: VariantSpecificationResponse) => retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).deleteVariantSpecification(validToken, item.id)),
    onSuccess: async () => {
      if (getAuthSession().version !== version) return;
      setDeleteTarget(null);
      setPageError(null);
      await refreshSpecifications();
    },
    onError: (error) => {
      setDeleteTarget(null);
      setPageError(getErrorMessage(error));
    },
  });

  const selectedVariant = variantsQuery.data?.find((variant) => variant.id === selectedVariantId);
  const inactiveVariant = selectedVariant ? isInactive(selectedVariant) : false;
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const specData = specificationsQuery.data;
  const specs = specData?.items ?? [];
  const specTotalPages = Math.max(1, specData?.totalPages ?? 1);
  const productData = productsQuery.data;
  const products = productData?.items ?? [];

  const selectProduct = (product: ProductResponse) => {
    setSelectedProduct(product);
    setSelectedVariantId('');
    setPage(1);
    setSearch('');
    setSearchTerm('');
    setForm(emptyForm);
    setEditingId(null);
    setFormError(null);
  };

  const startEdit = (item: VariantSpecificationResponse) => {
    setEditingId(item.id);
    setForm({ specName: item.specName, specValue: item.specValue, unit: item.unit ?? '' });
    setFormError(null);
    setPageError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
  };

  const submitProductSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProductPage(1);
    setProductTerm(productSearch.trim());
  };

  const submitSpecificationSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearchTerm(search.trim());
  };

  const submitForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!form.specName.trim() || !form.specValue.trim()) {
      setFormError('Vui lòng nhập tên thông số và giá trị.');
      return;
    }
    if (editingId) updateMutation.mutate();
    else createMutation.mutate();
  };

  return (
    <main className="min-h-[calc(100vh-68px)] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Danh mục sản phẩm</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{canManage ? 'Thông số kỹ thuật biến thể' : 'Tra cứu cấu hình'}</h1>
          <p className="mt-1 text-sm text-slate-500">Quản lý thông số theo từng cấu hình sản phẩm.</p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 flex-1">
              <label htmlFor="product-search" className="text-sm font-semibold text-slate-800">1. Chọn sản phẩm</label>
              {selectedProduct ? (
                <div className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-3">
                  <span className="min-w-0 truncate text-sm font-semibold text-slate-800">{selectedProduct.name}</span>
                  <button type="button" onClick={() => { setSelectedProduct(null); setSelectedVariantId(''); }} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:bg-white" aria-label="Đổi sản phẩm">
                    <X className="h-3.5 w-3.5" aria-hidden="true" /> Đổi
                  </button>
                </div>
              ) : (
                <>
                  <form onSubmit={submitProductSearch} className="mt-2 flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                      <input id="product-search" value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Tìm sản phẩm" className="h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                    </div>
                    <button type="submit" className="h-11 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700">Tìm</button>
                  </form>
                  {productsQuery.isLoading ? <p className="mt-3 text-sm text-slate-500">Đang tải sản phẩm…</p> : null}
                  {productsQuery.isError && <p role="alert" className="mt-3 text-sm text-red-700">{getErrorMessage(productsQuery.error)}</p>}
                  {productData && (
                    <div className="mt-3">
                      {products.length ? <ul className="max-h-52 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                        {products.map((product) => <li key={product.id}>
                          <button type="button" onClick={() => selectProduct(product)} className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-blue-50">
                            <span className="min-w-0 truncate text-sm font-medium text-slate-800">{product.name}</span>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${product.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{product.status === 'ACTIVE' ? 'Đang bán' : 'Ngừng bán'}</span>
                          </button>
                        </li>)}
                      </ul> : <p className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center text-sm text-slate-500">Không tìm thấy sản phẩm.</p>}
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>{productData.totalCount} sản phẩm</span>
                        <div className="flex items-center gap-2">
                          <button type="button" aria-label="Trang sản phẩm trước" disabled={!productData.hasPreviousPage} onClick={() => setProductPage((current) => Math.max(1, current - 1))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
                          <span>{productData.pageNumber ?? productPage} / {productData.totalPages}</span>
                          <button type="button" aria-label="Trang sản phẩm sau" disabled={!productData.hasNextPage} onClick={() => setProductPage((current) => current + 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <label htmlFor="variant-select" className="text-sm font-semibold text-slate-800">2. Chọn biến thể</label>
              <select id="variant-select" value={selectedVariantId} onChange={(event) => { setSelectedVariantId(event.target.value); setPage(1); setEditingId(null); setForm(emptyForm); }} disabled={!selectedProduct || variantsQuery.isLoading || !variantsQuery.data?.length} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400">
                <option value="">{!selectedProduct ? 'Chọn sản phẩm trước' : variantsQuery.isLoading ? 'Đang tải biến thể…' : 'Chọn biến thể'}</option>
                {(variantsQuery.data ?? []).map((variant) => <option key={variant.id} value={variant.id}>{variant.variantName} · {variant.sku}{isInactive(variant) ? ' · Ngừng bán' : ''}</option>)}
              </select>
              {variantsQuery.isError && <p role="alert" className="mt-2 text-sm text-red-700">{getErrorMessage(variantsQuery.error)}</p>}
              {selectedProduct && variantsQuery.data?.length === 0 && !variantsQuery.isLoading && <p className="mt-2 text-sm text-slate-500">Sản phẩm chưa có biến thể.</p>}
              {selectedVariant && inactiveVariant && <p className="mt-2 text-xs text-amber-700">Biến thể đang ngừng hoạt động. Có thể xem thông số nhưng không thể thêm thông số mới.</p>}
            </div>
          </div>
        </section>

        {selectedVariant && (
          <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
              <div>
                <h2 className="font-bold text-slate-900">Thông số kỹ thuật</h2>
                <p className="mt-1 text-xs text-slate-500">{selectedVariant.variantName} · SKU {selectedVariant.sku}</p>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {pageError && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{pageError}</p>}
              {canManage && <SpecificationEditor
          submitForm={submitForm}
          editingId={editingId}
          cancelEdit={cancelEdit}
          form={form}
          setForm={setForm}
          inactiveVariant={inactiveVariant}
          formError={formError}
          isSaving={isSaving}
        />}

              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <form onSubmit={submitSpecificationSearch} className="flex gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên hoặc giá trị" aria-label="Tìm thông số" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500 sm:w-64" />
                  </div>
                  <button type="submit" className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Tìm</button>
                </form>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600">Sắp xếp
                  <select value={`${sortBy}:${isDescending}`} onChange={(event) => { const [field, direction] = event.target.value.split(':'); setSortBy(field as 'specname' | 'specvalue'); setIsDescending(direction === 'true'); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-blue-500">
                    <option value="specname:false">Tên A–Z</option><option value="specname:true">Tên Z–A</option><option value="specvalue:false">Giá trị tăng dần</option><option value="specvalue:true">Giá trị giảm dần</option>
                  </select>
                </label>
              </div>

              {specificationsQuery.isLoading ? <div className="h-36 animate-pulse rounded-xl bg-slate-100" /> : specificationsQuery.isError ? (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-8 text-center text-sm text-red-700">{getErrorMessage(specificationsQuery.error)}</p>
              ) : specs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">Chưa có thông số kỹ thuật</p>
                  <p className="mt-1 text-xs text-slate-500">Thêm thông số để hiển thị đặc điểm của biến thể này.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Tên thông số</th><th className="px-4 py-3">Giá trị</th>{canManage && <th className="px-4 py-3 text-right">Thao tác</th>}</tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {specs.map((item) => <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 font-semibold text-slate-800">{item.specName}</td>
                        <td className="px-4 py-3.5 text-slate-600">{item.specValue}{item.unit ? ` ${item.unit}` : ''}</td>
                        {canManage && <td className="px-4 py-3.5"><div className="flex justify-end gap-2">
                          <button type="button" onClick={() => startEdit(item)} aria-label={`Sửa ${item.specName}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                          <button type="button" onClick={() => setDeleteTarget(item)} aria-label={`Xóa ${item.specName}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                        </div></td>}
                      </tr>)}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span>{specData?.totalCount ?? 0} thông số</span>
                <div className="flex items-center gap-2">
                  <button type="button" aria-label="Trang trước" disabled={!specData?.hasPreviousPage || specificationsQuery.isFetching} onClick={() => setPage((current) => Math.max(1, current - 1))} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
                  <span>{specData?.pageNumber ?? page} / {specTotalPages}</span>
                  <button type="button" aria-label="Trang sau" disabled={!specData?.hasNextPage || specificationsQuery.isFetching} onClick={() => setPage((current) => current + 1)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      {deleteTarget && <SpecificationDeleteDialog
          deleteTarget={deleteTarget}
          setDeleteTarget={setDeleteTarget}
          deleteMutation={deleteMutation}
        />}
    </main>
  );
}
