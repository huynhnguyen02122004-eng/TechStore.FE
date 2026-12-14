import { ProductGallery } from './components/ProductGallery';
import { ProductSpecifications } from './components/ProductSpecifications';
import { ProductImageLightbox } from './components/ProductImageLightbox';
import { formatCurrency } from './productDetailHelpers';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { AlertCircle, ChevronRight, MapPin, MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import {
  catalogService,
  type ProductImageResponse,
  type ProductResponse,
  type ProductVariantResponse,
  type VariantSpecificationResponse,
} from '../../../shared/api/endpoints/catalogApi';
import { getCurrentAccessToken } from '../../../shared/auth/authSession';
import { addOrIncrementAccountCartItem, getCartApiErrorMessage } from '../cart';
import { openCustomerChat } from '../chat';
import { categoryPath } from './categoryTree';
import { publicCategoryTreeQueryKey } from './useCategoryTree';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [product, setProduct] = useState<ProductResponse | null>(null);
  const [variants, setVariants] = useState<ProductVariantResponse[]>([]);
  const [images, setImages] = useState<ProductImageResponse[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isImageLightboxOpen, setIsImageLightboxOpen] = useState(false);
  const [loadedProductId, setLoadedProductId] = useState<string | null>(null);
  const [specificationResult, setSpecificationResult] = useState<{
    variantId: string;
    items: VariantSpecificationResponse[];
    error?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cartMessage, setCartMessage] = useState<string | null>(() =>
    (location.state as { accountCartItemAdded?: boolean } | null)?.accountCartItemAdded
      ? 'Đã thêm sản phẩm vào giỏ hàng.'
      : null,
  );
  const [cartError, setCartError] = useState<string | null>(null);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const token = getCurrentAccessToken();
  const categoryBreadcrumbQuery = useQuery({
    queryKey: ['storefront', 'public', 'category-breadcrumb', product?.categoryId],
    queryFn: ({ signal }) => catalogService.getPublicCategoryBreadcrumb(product?.categoryId ?? '', signal),
    enabled: Boolean(product?.categoryId && loadedProductId === id),
    retry: (count, requestError) =>
      !(axios.isAxiosError(requestError) && requestError.response?.status === 404) && count < 1,
  });
  const categoryUnavailable = Boolean(loadedProductId === id && product && (
    categoryBreadcrumbQuery.isError
    && axios.isAxiosError(categoryBreadcrumbQuery.error)
    && categoryBreadcrumbQuery.error.response?.status === 404
  ));

  const isLoading = Boolean(id) && loadedProductId !== id;
  const isLoadingSpecifications = Boolean(selectedVariantId) && specificationResult?.variantId !== selectedVariantId;
  const specifications = specificationResult?.variantId === selectedVariantId ? specificationResult.items : [];
  const specificationError =
    specificationResult?.variantId === selectedVariantId ? specificationResult.error ?? null : null;

  useEffect(() => {
    if (categoryUnavailable) void queryClient.invalidateQueries({ queryKey: publicCategoryTreeQueryKey });
  }, [categoryUnavailable, queryClient]);

  useEffect(() => {
    if (!id) return;
    let active = true;

    const loadProduct = Promise.all([
          catalogService.getProductById(id),
          catalogService.getVariants(id),
          catalogService.getProductImages(id),
        ]);

    loadProduct
      .then(([productData, variantData, imageData]) => {
        if (!active) return;
        setError(null);
        setProduct(productData);
        const isInactive = productData.status?.toUpperCase() === 'INACTIVE';
        const availableVariants = isInactive
          ? variantData
          : variantData.filter((variant) => !variant.status || variant.status.toUpperCase() === 'ACTIVE');
        setVariants(availableVariants);
        setSelectedVariantId(availableVariants[0]?.id ?? '');
        setSelectedImageIndex(0);
        setImages(
          [...imageData].sort(
            (a, b) =>
              Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)) ||
              (a.sortOrder ?? a.displayOrder ?? 0) - (b.sortOrder ?? b.displayOrder ?? 0),
          ),
        );
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            axios.isAxiosError(requestError) && requestError.response?.status === 404
              ? 'Sản phẩm không còn khả dụng.'
              : 'Không thể tải thông tin sản phẩm. Vui lòng thử lại.',
          );
        }
      })
      .finally(() => {
        if (active) setLoadedProductId(id);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!selectedVariantId) return;
    let active = true;

    catalogService.getVariantSpecifications(selectedVariantId)
      .then((data) => {
        if (active) {
          setSpecificationResult({
            variantId: selectedVariantId,
            items: data,
          });
        }
      })
      .catch(() => {
        if (active) {
          setSpecificationResult({
            variantId: selectedVariantId,
            items: [],
            error: 'Không thể tải thông số của cấu hình này.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedVariantId]);

  const selectedVariant = useMemo(
    () => variants.find((variant) => variant.id === selectedVariantId),
    [variants, selectedVariantId],
  );
  const isProductInactive = product?.status?.toUpperCase() === 'INACTIVE';
  const selectedImage = images[selectedImageIndex]?.imageUrl ?? product?.primaryImageUrl ?? product?.imageUrl;

  const moveImage = useCallback((direction: -1 | 1) => {
    if (images.length < 2) return;
    setSelectedImageIndex((current) => (current + direction + images.length) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (!isImageLightboxOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsImageLightboxOpen(false);
      if (event.key === 'ArrowLeft') moveImage(-1);
      if (event.key === 'ArrowRight') moveImage(1);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isImageLightboxOpen, moveImage]);

  const addSelectedItemToCart = async () => {
    if (!selectedVariant || !product || isProductInactive || isAddingToCart) return false;
    if (!token) {
      const params = new URLSearchParams({
        returnUrl: `/product/${product.id}`,
        addVariantId: selectedVariant.id,
      });
      navigate(`/login?${params.toString()}`);
      return false;
    }

    setIsAddingToCart(true);
    setCartMessage(null);
    setCartError(null);
    try {
      await addOrIncrementAccountCartItem(token, selectedVariant.id, 1);
      setCartMessage('Đã thêm sản phẩm vào giỏ hàng.');
      return true;
    } catch (requestError) {
      setCartError(getCartApiErrorMessage(requestError, 'Không thể thêm sản phẩm vào giỏ. Vui lòng thử lại.'));
      return false;
    } finally {
      setIsAddingToCart(false);
    }
  };

  const buySelectedNow = async () => {
    if (!selectedVariant || isProductInactive) return;
    if (!token && product) {
      const params = new URLSearchParams({
        returnUrl: '/checkout',
        addVariantId: selectedVariant.id,
      });
      navigate(`/login?${params.toString()}`);
      return;
    }
    const added = await addSelectedItemToCart();
    if (!added) return;
    navigate('/checkout');
  };

  if (isLoading) {
    return (
      <div className="min-h-[75vh] bg-[#f5f7fb] px-4 py-8">
        <div className="mx-auto max-w-[1500px] animate-pulse">
          <div className="h-5 w-64 rounded bg-slate-200" />
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(360px,1fr)]">
            <div className="h-[540px] rounded-2xl bg-white" />
            <div className="h-[540px] rounded-2xl bg-white" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-[#f5f7fb] px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white px-8 py-10 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">
            {error || 'Không tìm thấy sản phẩm'}
          </h1>
          <Link to="/" className="mt-5 inline-flex h-11 items-center rounded-lg bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700">
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  if (categoryUnavailable) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#f5f7fb] px-4">
        <section className="max-w-md rounded-2xl border border-slate-200 bg-white px-8 py-10 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-500" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">Sản phẩm không còn khả dụng</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Danh mục chứa sản phẩm này không còn được hiển thị.</p>
          <Link to="/" className="mt-5 inline-flex h-11 items-center rounded-lg bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700">
            Về danh sách sản phẩm
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] pb-28 text-slate-800">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-4 py-3 text-sm sm:px-6">
          <Link to="/" className="shrink-0 text-slate-500 hover:text-blue-600">Trang chủ</Link>
          {categoryBreadcrumbQuery.isPending ? (
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200" aria-label="Đang tải đường dẫn danh mục" />
          ) : categoryBreadcrumbQuery.isError ? (
            <span className="text-xs text-red-600">
              Không thể tải đường dẫn danh mục.
              <button type="button" onClick={() => void categoryBreadcrumbQuery.refetch()} className="ml-1 font-semibold underline">
                Thử lại
              </button>
            </span>
          ) : (categoryBreadcrumbQuery.data ?? []).map((item, index) => {
            const isCurrent = index === (categoryBreadcrumbQuery.data?.length ?? 0) - 1;
            return (
              <span key={item.id} className="flex min-w-0 items-center gap-2">
              <ChevronRight className="h-4 w-4 text-slate-400" />
                {isCurrent ? (
                  <span className="truncate text-slate-500">{item.name}</span>
                ) : (
                  <Link to={categoryPath(item, new URLSearchParams(location.search))} className="truncate text-slate-500 hover:text-blue-600">
                    {item.name}
                  </Link>
                )}
              </span>
            );
          })}
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate font-medium text-slate-700">{product.name}</span>
        </div>
      </div>

      <main className="mx-auto max-w-[1500px] px-4 pb-8 pt-5 sm:px-6">
        {isProductInactive && (
          <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
            Sản phẩm này hiện đã ngừng kinh doanh. Quý khách vui lòng tham khảo các dòng sản phẩm mới hơn.
          </div>
        )}
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-800 sm:text-2xl">{product.name}</h1>
          {product.brandName && <span className="text-sm text-slate-500">Thương hiệu: <strong>{product.brandName}</strong></span>}
          <button
            type="button"
            onClick={() => openCustomerChat({
              productId: product.id,
              productVariantId: selectedVariant?.id ?? null,
              productName: product.name,
              variantName: selectedVariant?.variantName ?? null,
              imageUrl: selectedImage ?? null,
            })}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Tư vấn sản phẩm
          </button>
          <a href="#specifications" className="text-sm font-medium text-blue-600 hover:text-blue-800">
            Xem thông số <span aria-hidden="true">⌄</span>
          </a>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(360px,1fr)]">
          <ProductGallery
          product={product}
          selectedImage={selectedImage}
          setIsImageLightboxOpen={setIsImageLightboxOpen}
          images={images}
          moveImage={moveImage}
          variants={variants}
          selectedVariantId={selectedVariantId}
          setSelectedVariantId={setSelectedVariantId}
          setSelectedImageIndex={setSelectedImageIndex}
          selectedImageIndex={selectedImageIndex}
        />

          <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6" aria-label="Chọn cấu hình sản phẩm">
            {variants.length > 0 ? (
              <>
                <div className="mt-7 border-t border-slate-100 pt-5">
                  <p className="flex items-center gap-1.5 text-sm text-slate-600">
                    Giá sản phẩm
                    <span className="inline-flex items-center gap-1 font-medium text-blue-600">
                      <MapPin className="h-4 w-4" />
                      Toàn quốc
                    </span>
                  </p>
                  {selectedVariant ? (
                    <>
                      <p className="mt-2 text-3xl font-extrabold tracking-tight text-red-600">
                        {formatCurrency(selectedVariant.price)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Mã sản phẩm: <strong className="text-slate-700">{selectedVariant.sku}</strong>
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">Chọn cấu hình để xem giá.</p>
                  )}
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Sản phẩm không có cấu hình khả dụng.
              </div>
            )}

            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-blue-300 bg-blue-50/80">
                <div className="flex items-center justify-between gap-3 border-b border-blue-100 px-4 py-3">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-blue-500">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                    </span>
                    Sản phẩm chính hãng
                  </span>
                  <span className="text-sm font-bold text-slate-800">Đã chọn</span>
                </div>
                <p className="px-4 py-3 text-sm text-slate-600">
                  Bảo hành theo nhà sản xuất{product.warrantyMonths ? ` · ${product.warrantyMonths} tháng` : ''}
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-xs text-slate-600">
                  <Truck className="h-4 w-4 shrink-0 text-blue-600" />
                  Giao hàng toàn quốc
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-xs text-slate-600">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  Hỗ trợ bảo hành chính hãng
                </div>
              </div>
              {cartMessage && (
                <p role="status" className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {cartMessage}{' '}
                  <Link to="/cart" className="font-bold underline">Xem giỏ hàng</Link>
                </p>
              )}
              {cartError && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{cartError}</p>}
            </div>
          </section>
        </div>

        <ProductSpecifications
          selectedVariant={selectedVariant}
          isLoadingSpecifications={isLoadingSpecifications}
          specificationError={specificationError}
          specifications={specifications}
        />

        {product.description && (
          <section className="mt-5 rounded-2xl bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-slate-800">Mô tả sản phẩm</h2>
            <div className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{product.description}</div>
          </section>
        )}
      </main>

      {isImageLightboxOpen && selectedImage && (
        <ProductImageLightbox
          product={product}
          selectedImage={selectedImage}
          setIsImageLightboxOpen={setIsImageLightboxOpen}
          images={images}
          moveImage={moveImage}
        />
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {selectedImage && (
              <img src={selectedImage} alt="" className="hidden h-14 w-14 rounded-lg border border-slate-200 object-contain sm:block" />
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">{product.name}</p>
              <p className="mt-1 text-xs text-slate-500">{selectedVariant?.variantName ?? 'Chưa chọn cấu hình'}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <div className="hidden text-right sm:block">
              <p className="text-xs text-slate-500">Tạm tính</p>
              <p className="mt-0.5 text-lg font-extrabold text-red-600">
                {selectedVariant ? formatCurrency(selectedVariant.price) : '—'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void addSelectedItemToCart()}
              disabled={!selectedVariant || isProductInactive || isAddingToCart}
              className="flex h-12 items-center justify-center rounded-xl border border-blue-500 px-3 text-xs font-bold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-sm"
            >
              <span className="sm:hidden">{isProductInactive ? 'Ngừng bán' : isAddingToCart ? 'Đang thêm…' : 'Thêm giỏ'}</span>
              <span className="hidden sm:inline">{isProductInactive ? 'Ngừng kinh doanh' : isAddingToCart ? 'Đang thêm…' : 'Thêm vào giỏ'}</span>
            </button>
            <button
              type="button"
              onClick={() => void buySelectedNow()}
              disabled={!selectedVariant || isProductInactive || isAddingToCart}
              className="h-12 rounded-xl bg-[#1b64c7] px-4 text-xs font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-6 sm:text-sm"
            >
              {isProductInactive ? 'Ngừng kinh doanh' : 'Mua ngay'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
