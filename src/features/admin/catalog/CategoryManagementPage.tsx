import { CategoryFormDialog } from './categories/components/CategoryFormDialog';
import { CategoryPauseDialog } from './categories/components/CategoryPauseDialog';
import {
  getApiError,
  getDescendantIds,
  buildCategoryRows,
  flattenCategoryResponse,
  emptyCategory,
  type CategoryFormData,
} from './categories/categoryHelpers';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, FolderTree, Pencil, Plus, Search, PauseCircle } from 'lucide-react';
import {
  createAdminCatalogService,
  type CategoryMutation,
  type CategoryResponse,
} from '../../../shared/api/endpoints/catalogApi';

export function CategoryManagementPage() {
  const token = getCurrentAccessToken() || '';
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [formData, setFormData] = useState<CategoryFormData>(emptyCategory);
  const [originalSortOrder, setOriginalSortOrder] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pauseTarget, setPauseTarget] = useState<CategoryResponse | null>(null);
  const [isPausing, setIsPausing] = useState(false);

  const loadKey = 'account';
  const isLoading = loadedKey !== loadKey;

  useEffect(() => {
    let active = true;
    retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).getCategoryTree())
      .then((data) => {
        if (!active) return;
        setCategories(flattenCategoryResponse(data));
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
  }, [token, loadKey]);

  const rows = useMemo(() => buildCategoryRows(categories), [categories]);
  const parentNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const visibleRows = rows.filter(({ category }) =>
    !normalizedSearch ||
    category.name.toLocaleLowerCase().includes(normalizedSearch) ||
    parentNameById.get(category.parentId ?? '')?.toLocaleLowerCase().includes(normalizedSearch),
  );
  const rootCount = categories.filter((category) => !category.parentId || !parentNameById.has(category.parentId)).length;
  const excludedParentIds = editingCategoryId
    ? new Set([editingCategoryId, ...getDescendantIds(categories, editingCategoryId)])
    : new Set<string>();
  const parentOptions = rows.filter(({ category }) => !excludedParentIds.has(category.id));

  const refreshCategories = async () => {
    const data = await retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).getCategoryTree());
    setCategories(flattenCategoryResponse(data));
  };

  const openCreateForm = () => {
    setEditingCategoryId(null);
    setFormData(emptyCategory);
    setOriginalSortOrder(0);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (category: CategoryResponse) => {
    setEditingCategoryId(category.id);
    setOriginalSortOrder(category.sortOrder ?? 0);
    setFormData({
      name: category.name,
      parentId: category.parentId ?? null,
      status: category.status?.toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const updateFormField = <K extends keyof CategoryFormData>(field: K, value: CategoryFormData[K]) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const submitCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const name = formData.name.trim();
    if (!name || name.length > 150) {
      setFormError('Tên danh mục phải có từ 1 đến 150 ký tự.');
      return;
    }

    const payload: CategoryMutation = {
      name,
      parentId: formData.parentId || null,
      sortOrder: editingCategoryId ? originalSortOrder : 0,
      status: formData.status,
    };
    if (editingCategoryId && excludedParentIds.has(payload.parentId ?? '')) {
      setFormError('Không thể chọn chính danh mục này hoặc danh mục con làm danh mục cha.');
      return;
    }

    setIsSaving(true);
    setFormError(null);
    setError(null);
    setNotice(null);
    try {
      if (editingCategoryId) {
        await retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).updateCategory(validToken, editingCategoryId, payload));
      } else {
        await retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).createCategory(validToken, { name: payload.name, parentId: payload.parentId, sortOrder: payload.sortOrder }));
      }

      setIsFormOpen(false);
      setNotice(editingCategoryId ? 'Đã cập nhật danh mục.' : 'Đã thêm danh mục.');
      try {
        setSearch('');
        await refreshCategories();
      } catch (refreshError: unknown) {
        setError(`Đã lưu danh mục nhưng không thể tải lại danh sách. ${getApiError(refreshError)}`);
      }
    } catch (saveError: unknown) {
      setFormError(getApiError(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const pauseCategory = async () => {
    if (!pauseTarget || isPausing) return;
    setIsPausing(true);
    setError(null);
    setNotice(null);
    try {
      await retryWithRefreshedSession(token, (validToken) => createAdminCatalogService(validToken).deleteCategory(validToken, pauseTarget.id));
      setPauseTarget(null);
      setNotice('Đã tạm dừng hoạt động danh mục.');
      try {
        await refreshCategories();
      } catch (refreshError: unknown) {
        setError(`Đã tạm dừng danh mục nhưng không thể tải lại danh sách. ${getApiError(refreshError)}`);
      }
    } catch (pauseError: unknown) {
      setError(getApiError(pauseError));
      setPauseTarget(null);
    } finally {
      setIsPausing(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-6 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Quản trị hệ thống</p>
            <h1 className="mt-1 text-2xl font-black">Quản lý danh mục</h1>
            <p className="mt-1 text-sm text-slate-500">Tạo cấu trúc danh mục cha – con cho sản phẩm.</p>
          </div>
          <button type="button" onClick={openCreateForm} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700">
            <Plus className="h-4 w-4" />
            Thêm danh mục
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>
        )}

        <div className="mb-5 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Tổng danh mục</p>
            <p className="mt-1 text-2xl font-extrabold">{categories.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Danh mục gốc</p>
            <p className="mt-1 text-2xl font-extrabold">{rootCount}</p>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="font-bold">Cấu trúc danh mục</h2>
              <p className="mt-1 text-xs text-slate-500">Danh mục cha và danh mục con được hiển thị theo cấp bậc.</p>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm danh mục..."
                aria-label="Tìm danh mục"
                className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5" aria-label="Đang tải danh mục">
              {[1, 2, 3].map((item) => <div key={item} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
            </div>
          ) : visibleRows.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <FolderTree className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 font-semibold">{error ? 'Chưa thể tải danh mục' : 'Không tìm thấy danh mục'}</h3>
              <p className="mt-1 text-sm text-slate-500">{error ? 'Kiểm tra kết nối hoặc quyền quản trị rồi thử lại.' : 'Thử từ khóa khác hoặc thêm danh mục mới.'}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3">Tên danh mục</th>
                    <th scope="col" className="px-5 py-3">Danh mục cha</th>
                    <th scope="col" className="px-5 py-3">Trạng thái</th>
                    <th scope="col" className="px-5 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.map(({ category, depth, childCount }) => (
                    <tr key={category.id} className="transition hover:bg-blue-50/40">
                      <td className="px-5 py-4">
                        <div className="flex min-w-0 items-center gap-2" style={{ paddingLeft: `${depth * 24}px` }}>
                          {depth > 0 && <span aria-hidden="true" className="mr-1 h-5 w-px bg-slate-300" />}
                          <FolderTree className={`h-4 w-4 shrink-0 ${depth ? 'text-slate-400' : 'text-blue-600'}`} />
                          <span className="truncate text-sm font-semibold">{category.name}</span>
                          {childCount > 0 && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">{childCount} con</span>}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{category.parentId ? parentNameById.get(category.parentId) || 'Không rõ' : 'Danh mục gốc'}</td>
                      <td className="px-5 py-4 text-sm">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category.isVisible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                          {category.status === 'INACTIVE' ? 'Tạm dừng hoạt động' : category.isVisible ? 'Đang hoạt động' : 'Đang hoạt động · Ẩn do danh mục cha'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => openEditForm(category)} aria-label={`Sửa ${category.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setPauseTarget(category)} disabled={category.status === 'INACTIVE'} aria-label={`Tạm dừng hoạt động ${category.name}`} title={category.status === 'INACTIVE' ? 'Danh mục đang tạm dừng; mở sửa để bật hoạt động lại' : 'Tạm dừng hoạt động'} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40">
                            <PauseCircle className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {isFormOpen && (
        <CategoryFormDialog
          isSaving={isSaving}
          setIsFormOpen={setIsFormOpen}
          editingCategoryId={editingCategoryId}
          submitCategory={submitCategory}
          formData={formData}
          updateFormField={updateFormField}
          parentOptions={parentOptions}
          formError={formError}
        />
      )}

      {pauseTarget && (
        <CategoryPauseDialog
          pauseTarget={pauseTarget}
          isPausing={isPausing}
          setPauseTarget={setPauseTarget}
          categories={categories}
          pauseCategory={pauseCategory}
        />
      )}
    </main>
  );
}
