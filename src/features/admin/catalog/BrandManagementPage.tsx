import { BrandFormDialog } from './brands/components/BrandFormDialog';
import { BrandDeleteDialog } from './brands/components/BrandDeleteDialog';
import { getApiError, isValidLogoUrl, isValidLogoFile, emptyBrand } from './brands/brandHelpers';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import { catalogService, type BrandMutation, type BrandResponse } from '../../../shared/api/endpoints/catalogApi';

export function BrandManagementPage() {
  const token = getCurrentAccessToken() || '';
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [formData, setFormData] = useState<BrandMutation>(emptyBrand);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [logoUrlError, setLogoUrlError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BrandResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const loadKey = 'account';
  const isLoading = loadedKey !== loadKey;

  useEffect(() => {
    let active = true;
    retryWithRefreshedSession(token, (validToken) => catalogService.listBrands(validToken, { pageNumber, pageSize: 20, searchTerm: search }))
      .then((data) => {
        if (!active) return;
        setBrands(data.items);
        setTotalPages(data.totalPages);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setLoadedKey(loadKey);
      });

    return () => {
      active = false;
    };
  }, [token, loadKey, search, pageNumber]);

  const visibleBrands = brands;

  const refreshBrands = async (targetPage = pageNumber, targetSearch = search) => {
    const data = await retryWithRefreshedSession(token, (validToken) => catalogService.listBrands(validToken, { pageNumber: targetPage, pageSize: 20, searchTerm: targetSearch }));
    setBrands(data.items);
    setTotalPages(data.totalPages);
  };

  const openCreateForm = () => {
    setEditingBrandId(null);
    setFormData(emptyBrand);
    setLogoFile(null);
    setLogoPreview('');
    setFormError(null);
    setLogoUrlError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (brand: BrandResponse) => {
    setEditingBrandId(brand.id);
    setFormData({ name: brand.name, logoUrl: brand.logoUrl ?? '', status: brand.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE' });
    setLogoFile(null);
    setLogoPreview(brand.logoUrl ?? '');
    setFormError(null);
    setLogoUrlError(null);
    setIsFormOpen(true);
  };

  const submitBrand = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = formData.name.trim();
    if (!name) {
      setFormError('Vui lòng nhập tên thương hiệu.');
      return;
    }
    const logoUrl = formData.logoUrl?.trim() ?? '';
    if (logoFile && !isValidLogoFile(logoFile)) {
      setLogoUrlError('Chỉ hỗ trợ ảnh JPG, JPEG, PNG hoặc WebP tối đa 5 MB.');
      return;
    }
    if (logoUrl && !isValidLogoUrl(logoUrl)) {
      setLogoUrlError('URL logo phải dùng HTTPS trên res.cloudinary.com và tối đa 1000 ký tự.');
      return;
    }
    setLogoUrlError(null);
    const payload: BrandMutation = { name, logoUrl: logoUrl || null, status: formData.status ?? 'ACTIVE' };

    setIsSaving(true);
    setFormError(null);
    setError(null);
    setNotice(null);
    try {
      if (logoFile) payload.logoUrl = (await retryWithRefreshedSession(token, (validToken) => catalogService.uploadBrandLogo(validToken, logoFile))).logoUrl;
      if (editingBrandId) {
        await retryWithRefreshedSession(token, (validToken) => catalogService.updateBrand(validToken, editingBrandId, payload));
      } else {
        await retryWithRefreshedSession(token, (validToken) => catalogService.createBrand(validToken, payload));
      }

      setIsFormOpen(false);
      setNotice(editingBrandId ? 'Cập nhật thương hiệu thành công!' : 'Thêm thương hiệu thành công!');
      try {
        setSearch('');
        setPageNumber(1);
        await refreshBrands(1, '');
      } catch (refreshError: unknown) {
        setError(`Lưu thương hiệu nhưng không thể tải lại danh sách. ${getApiError(refreshError)}`);
      }
    } catch (saveError: unknown) {
      setFormError(getApiError(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteBrand = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    setNotice(null);
    try {
      await retryWithRefreshedSession(token, (validToken) => catalogService.deleteBrand(validToken, deleteTarget.id));
      setDeleteTarget(null);
      setNotice('Xóa thương hiệu thành công!');
      try {
        await refreshBrands();
      } catch (refreshError: unknown) {
        setError(`Đã xóa thương hiệu nhưng không thể tải lại danh sách. ${getApiError(refreshError)}`);
      }
    } catch (deleteError: unknown) {
      setError(getApiError(deleteError));
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-6 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị hệ thống</p>
            <h1 className="mt-1 text-2xl font-extrabold">Quản lý thương hiệu</h1>
            <p className="mt-1 text-sm text-slate-500">Quản lý các thương hiệu được sử dụng để phân loại sản phẩm.</p>
          </div>
          <button type="button" onClick={openCreateForm} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700">
            <Plus className="h-4 w-4" />
            Thêm thương hiệu
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Tag className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold">Danh sách thương hiệu</h2>
                <p className="mt-0.5 text-xs text-slate-500">{brands.length} thương hiệu</p>
              </div>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPageNumber(1); }}
                placeholder="Tìm thương hiệu..."
                aria-label="Tìm thương hiệu"
                className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5" aria-label="Äang tải thương hiệu">
              {[1, 2, 3].map((item) => <div key={item} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
            </div>
          ) : visibleBrands.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <Tag className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 font-semibold">{error ? 'Chưa thể tải thương hiệu' : 'Không tìm thấy thương hiệu'}</h3>
              <p className="mt-1 text-sm text-slate-500">{error ? 'Kiá»ƒm tra káº¿t ná»‘i hoáº·c quyá»n quản trị rồi thử lại.' : 'Thử từ khóa khác hoặc thêm thương hiệu mới.'}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3">Thương hiệu và logo</th>
                    <th scope="col" className="px-5 py-3">Mã</th>
                    <th scope="col" className="px-5 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleBrands.map((brand) => (
                    <tr key={brand.id} className="transition hover:bg-blue-50/40">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span aria-hidden="true" className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-blue-50 to-indigo-100 text-sm font-extrabold text-blue-700">
                            {brand.name.slice(0, 1).toUpperCase()}
                            {brand.logoUrl && <img key={brand.logoUrl} src={brand.logoUrl} alt="" onError={(event) => { event.currentTarget.hidden = true; }} className="absolute inset-0 h-full w-full bg-white object-contain p-1" />}
                          </span>
                          <span className="text-sm font-semibold">{brand.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{brand.slug ?? brand.id}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => openEditForm(brand)} aria-label={`Sửa ${brand.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(brand)} aria-label={`Xóa ${brand.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!isLoading && totalPages > 1 && <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm">
            <span className="text-slate-500">Trang {pageNumber} / {totalPages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={pageNumber <= 1} onClick={() => setPageNumber((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Trước</button>
              <button type="button" disabled={pageNumber >= totalPages} onClick={() => setPageNumber((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Sau</button>
            </div>
          </div>}
        </section>
      </div>

      {isFormOpen && (
        <BrandFormDialog
          isSaving={isSaving}
          setIsFormOpen={setIsFormOpen}
          editingBrandId={editingBrandId}
          submitBrand={submitBrand}
          formData={formData}
          setFormData={setFormData}
          setLogoFile={setLogoFile}
          setLogoUrlError={setLogoUrlError}
          setLogoPreview={setLogoPreview}
          logoUrlError={logoUrlError}
          logoPreview={logoPreview}
          formError={formError}
        />
      )}

      {deleteTarget && (
        <BrandDeleteDialog
          deleteTarget={deleteTarget}
          isDeleting={isDeleting}
          setDeleteTarget={setDeleteTarget}
          deleteBrand={deleteBrand}
        />
      )}
    </main>
  );
}
