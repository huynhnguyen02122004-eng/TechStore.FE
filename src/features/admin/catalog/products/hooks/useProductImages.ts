import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ProductResponse, ProductImageResponse } from '../../../../../shared/api/dto/catalog.dto';
import { getApiError, getImageUploadError } from '../../../../../shared/api/apiError';
import { sortProductImages, validateProductImage } from '../productForm';
import { productQueryKeys, type AdminProductListData } from '../productQueryKeys';
import { useProductRequest } from './useProductRequest';

export function useProductImages(product: ProductResponse, onNotice: (notice: string) => void) {
  const { request, accountId, enabled, isCurrentSession } = useProductRequest();
  const client = useQueryClient();
  const key = productQueryKeys.images(accountId, product.id);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageVariantId, setImageVariantId] = useState('');
  const [imageIsPrimary, setImageIsPrimary] = useState(false);
  const [sortOrderOverride, setSortOrderOverride] = useState<number | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [imageUploadProgress, setImageUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => request(async (service) => sortProductImages(await service.getProductImages(product.id, signal))),
    enabled, retry: false,
  });
  const images = query.data ?? [];
  const imageSortOrder = sortOrderOverride ?? images.length;
  useEffect(() => { if (imagePreviewUrl) return () => URL.revokeObjectURL(imagePreviewUrl); }, [imagePreviewUrl]);
  const clearSelectedImage = () => {
    if (imageFileInputRef.current) imageFileInputRef.current.value = '';
    setImageFile(null);
    setImagePreviewUrl(null);
  };
  const refreshImages = async () => {
    const next = await request((service) => service.getProductImages(product.id));
    if (isCurrentSession()) client.setQueryData(key, sortProductImages(next));
  };
  const refreshProductLists = () => client.invalidateQueries({ queryKey: productQueryKeys.lists(accountId) });
  const upload = useMutation({
    mutationFn: ({ file, variantId, isPrimary, sortOrder }: { file: File; variantId: string; isPrimary: boolean; sortOrder: number }) =>
      request((service, token) => service.uploadProductImage(token, file, {
        productId: product.id, variantId: variantId || undefined, isPrimary, sortOrder,
      }, (progress) => { if (isCurrentSession()) setImageUploadProgress(progress); })),
    onSuccess: async (uploadedImage, variables) => {
      if (!isCurrentSession()) return;
      setImageUploadProgress(100);
      client.setQueryData<ProductImageResponse[]>(key, (current) => sortProductImages([...(current ?? []), { ...uploadedImage, sortOrder: uploadedImage.sortOrder ?? variables.sortOrder }]));
      if (variables.isPrimary) {
        client.setQueriesData<AdminProductListData>({ queryKey: productQueryKeys.lists(accountId) }, (current) => current && ({ ...current,
          items: current.items.map((item) => item.id === product.id ? { ...item, imageUrl: uploadedImage.imageUrl, primaryImageUrl: uploadedImage.imageUrl } : item),
        }));
      }
      onNotice('Đã tải ảnh sản phẩm lên thành công.');
      clearSelectedImage();
      setImageIsPrimary(false);
      setSortOrderOverride(variables.sortOrder + 1);
      try { await refreshImages(); }
      catch (failure) { if (isCurrentSession()) setError(`Ảnh đã được tải lên nhưng không thể làm mới danh sách. ${getApiError(failure)}`); }
      if (isCurrentSession()) void refreshProductLists();
    },
    onError: (failure) => { if (isCurrentSession()) setImageUploadError(getImageUploadError(failure)); },
  });
  const change = useMutation({
    mutationFn: async ({ image, remove }: { image: ProductImageResponse; remove: boolean }) => {
      await request(async (service, token) => {
        if (remove) await service.deleteProductImage(token, image.id!);
        else await service.updateProductImage(token, image.id!, {
          productId: product.id, imageUrl: image.imageUrl, isPrimary: true, displayOrder: image.displayOrder ?? image.sortOrder,
        });
      });
      return request((service) => service.getProductImages(product.id));
    },
    onSuccess: (next) => {
      if (!isCurrentSession()) return;
      client.setQueryData(key, next);
      void refreshProductLists();
    },
    onError: (failure) => { if (isCurrentSession()) setError(getApiError(failure)); },
  });
  const handleImageFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const invalid = validateProductImage(file);
    setImageUploadError(invalid);
    if (invalid) { clearSelectedImage(); return; }
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };
  const uploadImage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (upload.isPending) return;
    if (!imageFile) { setImageUploadError('Vui lòng chọn ảnh cần tải lên.'); return; }
    setImageUploadProgress(0);
    setImageUploadError(null);
    setError(null);
    upload.mutate({ file: imageFile, variantId: imageVariantId, isPrimary: imageIsPrimary, sortOrder: imageSortOrder });
  };
  const changeImage = (image: ProductImageResponse, remove: boolean) => {
    if (!image.id || change.isPending) return;
    setError(null);
    setSortOrderOverride(imageSortOrder);
    change.mutate({ image, remove });
  };
  return {
    images, imageFile, imagePreviewUrl, imageVariantId, setImageVariantId,
    imageIsPrimary, setImageIsPrimary, imageSortOrder, setImageSortOrder: setSortOrderOverride,
    imageUploadError, imageUploadProgress, imageFileInputRef, handleImageFileChange, uploadImage,
    isUploadingImage: upload.isPending, busy: query.isPending || change.isPending,
    error: error ?? (query.error ? getApiError(query.error) : null),
    setPrimaryImage: (image: ProductImageResponse) => changeImage(image, false),
    deleteImage: (image: ProductImageResponse) => changeImage(image, true),
  };
}
