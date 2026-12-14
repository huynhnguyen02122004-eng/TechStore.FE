import { HomePromotions } from './components/HomePromotions';
import { CatalogFilters } from './components/CatalogFilters';
import { ProductCardDetails } from './components/ProductCardDetails';
import { bannerSlides } from './homeBanners';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { AlertCircle, ArrowLeft, ArrowRight, ChevronDown, ChevronRight, Laptop } from 'lucide-react';
import {
  catalogService,
  type BrandResponse,
  type PagedResult,
  type ProductResponse,
} from '../../../shared/api/endpoints/catalogApi';
import { categoryPath, findCategoryPath, type CategoryNode } from './categoryTree';
import { publicCategoryTreeQueryKey, useCategoryTree } from './useCategoryTree';

const emptyPage: PagedResult<ProductResponse> = {
  items: [],
  pageIndex: 1,
  totalPages: 0,
  totalCount: 0,
  hasPreviousPage: false,
  hasNextPage: false,
};

export function HomePage() {
  const [urlParams, setUrlParams] = useSearchParams();
  const { slug: routeSlug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { categories, isLoading: isLoadingCategories, error: categoryTreeError, retry: retryCategories } = useCategoryTree();
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const activeBanner = bannerSlides[activeBannerIndex];
  const categoryId = urlParams.get('categoryId') ?? '';
  const brandId = urlParams.get('brandId') ?? '';
  const searchTerm = (urlParams.get('searchTerm') ?? '').slice(0, 200);
  const pageNumberValue = Number(urlParams.get('pageNumber') ?? 1);
  const pageNumber = Number.isInteger(pageNumberValue) && pageNumberValue > 0 ? pageNumberValue : 1;
  const pageSizeValue = Number(urlParams.get('pageSize') ?? 12);
  const pageSize = Number.isInteger(pageSizeValue) && pageSizeValue >= 1 && pageSizeValue <= 100
    ? pageSizeValue
    : 12;
  const requestedSortBy = urlParams.get('sortBy') ?? 'updatedAt';
  const sortBy = ['name', 'slug', 'createdAt', 'updatedAt'].includes(requestedSortBy)
    ? requestedSortBy
    : 'updatedAt';
  const isDescending = urlParams.get('isDescending') !== 'false';
  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    setUrlParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === '') next.delete(key);
        else next.set(key, value);
      });
      if (resetPage && !Object.prototype.hasOwnProperty.call(updates, 'pageNumber')) {
        next.delete('pageNumber');
      }
      return next;
    });
  };

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const intervalId = window.setInterval(() => {
      setActiveBannerIndex((current) => (current + 1) % bannerSlides.length);
    }, 6000);
    return () => window.clearInterval(intervalId);
  }, []);

  const showBanner = (index: number) => {
    setActiveBannerIndex((index + bannerSlides.length) % bannerSlides.length);
  };

  const brandsQuery = useQuery({
    queryKey: ['storefront', 'public', 'brands'],
    queryFn: () => catalogService.getBrands(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const brands = (brandsQuery.data ?? []).filter((brand: BrandResponse) => brand.status?.toUpperCase() === 'ACTIVE');
  const categoryQuery = useQuery({
    queryKey: ['storefront', 'public', 'category', categoryId],
    queryFn: ({ signal }) => catalogService.getPublicCategoryById(categoryId, signal),
    enabled: Boolean(categoryId),
    retry: (count, error) => !(axios.isAxiosError(error) && error.response?.status === 404) && count < 1,
  });
  const breadcrumbQuery = useQuery({
    queryKey: ['storefront', 'public', 'category-breadcrumb', categoryId],
    queryFn: ({ signal }) => catalogService.getPublicCategoryBreadcrumb(categoryId, signal),
    enabled: Boolean(categoryId),
    retry: (count, error) => !(axios.isAxiosError(error) && error.response?.status === 404) && count < 1,
  });
  const categoryUnavailable = Boolean(
    (routeSlug && !categoryId) || (categoryId && (
      (categoryQuery.isError && axios.isAxiosError(categoryQuery.error) && categoryQuery.error.response?.status === 404)
      || (breadcrumbQuery.isError && axios.isAxiosError(breadcrumbQuery.error) && breadcrumbQuery.error.response?.status === 404)
    )),
  );
  const categoryRequestError = Boolean(categoryId && (categoryQuery.isError || breadcrumbQuery.isError) && !categoryUnavailable);

  useEffect(() => {
    if (!categoryId || !categoryUnavailable) return;
    void queryClient.invalidateQueries({ queryKey: publicCategoryTreeQueryKey });
  }, [categoryId, categoryUnavailable, queryClient]);

  const productQuery = useQuery({
    queryKey: ['storefront', 'public', 'products', {
      categoryId, brandId, searchTerm, pageNumber, pageSize, sortBy, isDescending,
    }],
    queryFn: async ({ signal }) => {
      const result = await catalogService.getProducts({
        pageNumber,
        pageSize,
        categoryId: categoryId || undefined,
        includeDescendants: Boolean(categoryId),
        brandId: brandId || undefined,
        searchTerm: searchTerm || undefined,
        sortBy,
        isDescending,
      }, undefined, signal);
      return {
        ...result,
        items: await catalogService.getProductsWithPrimaryImages(result.items, signal),
      };
    },
    enabled: categoryId
      ? categoryQuery.isSuccess && breadcrumbQuery.isSuccess
      : !routeSlug,
    retry: 1,
  });
  const products = productQuery.data ?? emptyPage;
  const isLoadingProducts = productQuery.isPending
    || Boolean(categoryId && (categoryQuery.isPending || breadcrumbQuery.isPending));
  const isLoadingFilters = isLoadingCategories || brandsQuery.isPending;
  const categoryNames = useMemo(() => {
    const names = new Map<string, string>();
    const visit = (items: typeof categories) => items.forEach((item) => {
      names.set(item.id, item.name);
      visit(item.children);
    });
    visit(categories);
    return names;
  }, [categories]);
  const brandNames = useMemo(() => new Map(brands.map((brand) => [brand.id, brand.name])), [brands]);

  const activeFilterCount = useMemo(
    () => Number(Boolean(categoryId)) + Number(Boolean(brandId)) + Number(Boolean(searchTerm)),
    [categoryId, brandId, searchTerm],
  );
  const selectedCategory = categoryQuery.data;
  const categoryBreadcrumb = breadcrumbQuery.data ?? [];
  const selectedTreeNode = findCategoryPath(categories, categoryId)?.slice(-1)[0];

  const clearFilters = () => {
    const next = new URLSearchParams(urlParams);
    ['categoryId', 'brandId', 'searchTerm', 'pageNumber'].forEach((key) => next.delete(key));
    navigate(`/${next.toString() ? `?${next}` : ''}`);
  };

  const handlePageSize = (event: ChangeEvent<HTMLSelectElement>) => {
    updateParams({ pageSize: event.target.value });
  };

  const handleSort = (event: ChangeEvent<HTMLSelectElement>) => {
    const [nextSortBy, direction] = event.target.value.split(':');
    updateParams({
      sortBy: nextSortBy,
      isDescending: direction === 'desc' ? null : 'false',
    });
  };

  const selectCategory = (category?: CategoryNode) => {
    navigate(categoryPath(category, urlParams));
  };
  if (categoryUnavailable) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#f5f7fb] px-4 py-10">
        <section className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-500" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Danh mục không còn khả dụng</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Danh mục này có thể đã bị ẩn hoặc không còn tồn tại. Hãy quay lại để xem các sản phẩm đang được bán.
          </p>
          <Link to="/" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            Về tất cả sản phẩm
          </Link>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-500 selection:text-white">
      {!categoryId && <HomePromotions
          activeBanner={activeBanner}
          activeBannerIndex={activeBannerIndex}
          navigate={navigate}
          showBanner={showBanner}
        />}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {categoryId && (
          <div className="mb-6">
            <nav aria-label="Đường dẫn danh mục">
              <ol className="flex flex-wrap items-center gap-2 text-sm">
                <li><Link to="/" className="text-slate-500 hover:text-blue-700">Trang chủ</Link></li>
                {categoryBreadcrumb.map((item, index) => {
                  const isCurrent = index === categoryBreadcrumb.length - 1;
                  return (
                    <li key={item.id} className="flex min-w-0 items-center gap-2">
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      {isCurrent ? (
                        <span aria-current="page" className="truncate font-semibold text-slate-800">{item.name}</span>
                      ) : (
                        <Link to={categoryPath(item, urlParams)} className="truncate text-slate-500 hover:text-blue-700">
                          {item.name}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {selectedCategory?.name ?? selectedTreeNode?.name ?? 'Danh mục sản phẩm'}
            </h1>
          </div>
        )}

        {(categoryTreeError || brandsQuery.isError || categoryRequestError) && (
          <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {categoryRequestError
                ? 'Không thể tải thông tin danh mục. Vui lòng thử lại.'
                : categoryTreeError
                  ? categoryTreeError
                  : 'Không thể tải danh sách thương hiệu.'}
            </span>
            <button
              type="button"
              onClick={() => {
                if (categoryTreeError) retryCategories();
                if (brandsQuery.isError) void brandsQuery.refetch();
                if (categoryRequestError) {
                  void categoryQuery.refetch();
                  void breadcrumbQuery.refetch();
                }
              }}
              className="min-h-10 rounded-lg px-3 font-semibold text-red-800 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              Thử lại
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-8">
          <CatalogFilters
          activeFilterCount={activeFilterCount}
          clearFilters={clearFilters}
          isLoadingFilters={isLoadingFilters}
          categoryTreeError={categoryTreeError}
          retryCategories={retryCategories}
          categoryId={categoryId}
          selectCategory={selectCategory}
          categories={categories}
          brands={brands}
          brandId={brandId}
          updateParams={updateParams}
        />

          <section>
            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600" aria-live="polite">
                Tìm thấy <strong className="text-slate-950">{products.totalCount}</strong> sản phẩm phù hợp
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  Sắp xếp
                  <span className="relative">
                    <select
                      value={sortBy ? `${sortBy}:${isDescending ? 'desc' : 'asc'}` : ''}
                      onChange={handleSort}
                      className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-9 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      aria-label="Sắp xếp sản phẩm"
                    >
                      <option value="updatedAt:desc">Mới cập nhật</option>
                      <option value="updatedAt:asc">Cũ cập nhật</option>
                      <option value="createdAt:desc">Sản phẩm mới</option>
                      <option value="createdAt:asc">Sản phẩm cũ</option>
                      <option value="name:asc">Tên A–Z</option>
                      <option value="name:desc">Tên Z–A</option>
                      <option value="slug:asc">Tên đường dẫn A–Z</option>
                      <option value="slug:desc">Tên đường dẫn Z–A</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </span>
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  Hiển thị
                  <span className="relative">
                  <select
                    value={pageSize}
                    onChange={handlePageSize}
                    className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-9 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    aria-label="Số sản phẩm mỗi trang"
                  >
                    <option value={12}>12</option>
                    <option value={20}>20</option>
                    <option value={24}>24</option>
                    <option value={48}>48</option>
                    <option value={100}>100</option>
                    {![12, 20, 24, 48, 100].includes(pageSize) && (
                      <option value={pageSize}>{pageSize}</option>
                    )}
                  </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </span>
                </label>
              </div>
            </div>

            {categoryRequestError ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                <p className="text-sm text-red-700">Thông tin danh mục chưa tải được nên chưa thể hiển thị sản phẩm.</p>
                <button type="button" onClick={() => { void categoryQuery.refetch(); void breadcrumbQuery.refetch(); }} className="mt-3 min-h-10 rounded-lg bg-white px-4 text-sm font-semibold text-red-700 shadow-sm hover:bg-red-100">
                  Thử tải lại
                </button>
              </div>
            ) : productQuery.isError ? (
              <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                <p className="text-sm text-red-700">Không thể tải danh sách sản phẩm. Vui lòng thử lại.</p>
                <button type="button" onClick={() => void productQuery.refetch()} className="mt-3 min-h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700">
                  Thử tải lại
                </button>
              </div>
            ) : isLoadingProducts ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array.from({ length: pageSize > 12 ? 12 : pageSize }).map((_, index) => (
                  <div key={index} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
                ))}
              </div>
            ) : products.items.length === 0 ? (
              <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 text-center">
                <Laptop className="mb-3 h-10 w-10 text-slate-300" />
                <h2 className="text-lg font-bold text-slate-900">
                  {categoryId ? 'Danh mục chưa có sản phẩm phù hợp' : 'Không tìm thấy sản phẩm'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">Hãy thay đổi từ khóa hoặc bỏ một bộ lọc.</p>
                {activeFilterCount > 0 && (
                  <button type="button" onClick={clearFilters} className="mt-4 h-10 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700">
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {products.items.map((product) => {
                    const isInactive = product.status?.toUpperCase() === 'INACTIVE';
                    return (
                    <Link
                      key={product.id}
                      to={`/product/${product.id}`}
                      className="group min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-slate-200/60"
                    >
                      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50/60">
                        {(product.primaryImageUrl || product.imageUrl) && (
                          <img
                            src={product.primaryImageUrl || product.imageUrl}
                            alt={product.name}
                            className={`h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-105 ${isInactive ? 'grayscale opacity-70' : ''}`}
                          />
                        )}
                        {isInactive && <span className="absolute bottom-3 left-3 rounded-full bg-slate-800/90 px-3 py-1.5 text-xs font-bold text-white">Ngừng kinh doanh</span>}
                        {(product.categoryName || (product.categoryId && categoryNames.get(product.categoryId))) && (
                          <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                            {product.categoryName || (product.categoryId && categoryNames.get(product.categoryId))}
                          </span>
                        )}
                        {(product.brandName || (product.brandId && brandNames.get(product.brandId))) && (
                          <span className="absolute right-3 top-3 rounded-full bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                            {product.brandName || (product.brandId && brandNames.get(product.brandId))}
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <h2 className="min-h-12 line-clamp-2 text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-blue-700">
                          {product.name}
                        </h2>
                        <div className="mt-3 border-t border-slate-100 pt-3">
                          <ProductCardDetails product={product} />
                        </div>
                        <div className="mt-2 flex justify-end">
                          <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-blue-600" aria-hidden="true" />
                        </div>
                      </div>
                    </Link>
                    );
                  })}
                </div>

                {products.totalPages > 1 && (
                  <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Phân trang sản phẩm">
                    <button
                      type="button"
                      disabled={!products.hasPreviousPage}
                      onClick={() => updateParams({ pageNumber: String(Math.max(1, pageNumber - 1)) }, false)}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 transition hover:border-blue-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Trước
                    </button>
                    <span className="flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-600">
                      Trang <strong className="mx-1 text-slate-950">{products.pageIndex}</strong> / {products.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={!products.hasNextPage}
                      onClick={() => updateParams({ pageNumber: String(pageNumber + 1) }, false)}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 transition hover:border-blue-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Sau
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </nav>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
