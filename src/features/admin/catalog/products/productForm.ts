import type { CategoryResponse, ProductMutation, ProductVariantMutation, ProductImageResponse } from '../../../../shared/api/dto/catalog.dto.ts';

export const emptyProduct: ProductMutation = {
  name: '', categoryId: '', brandId: '', description: '', warrantyMonths: 12, status: 'ACTIVE',
};

export const createEmptyVariant = (productId = ''): ProductVariantMutation => ({
  productId, sku: '', price: 0, variantName: '', weightGrams: 0,
  lengthCm: 0, widthCm: 0, heightCm: 0, status: 'ACTIVE',
});

export function validateProduct(form: ProductMutation): string | null {
  if (!form.name.trim() || form.name.trim().length > 250) return 'Tên sản phẩm phải có từ 1 đến 250 ký tự.';
  if (!form.categoryId || !form.brandId) return 'Vui lòng chọn danh mục và thương hiệu.';
  if (!Number.isInteger(form.warrantyMonths) || form.warrantyMonths < 0) return 'Thời gian bảo hành phải là số nguyên từ 0 trở lên.';
  return null;
}

export function productPayload(form: ProductMutation): ProductMutation {
  return { ...form, name: form.name.trim(), description: form.description?.trim() || undefined, status: form.status ?? 'ACTIVE' };
}

export function validateVariant(form: ProductVariantMutation): string | null {
  if (!form.sku.trim() || !form.variantName.trim()) return 'Vui lòng nhập SKU và tên cấu hình biến thể.';
  if (!Number.isFinite(form.price) || form.price < 0) return 'Giá biến thể phải lớn hơn hoặc bằng 0.';
  const measurements = [
    ['Khối lượng', form.weightGrams], ['Chiều dài', form.lengthCm],
    ['Chiều rộng', form.widthCm], ['Chiều cao', form.heightCm],
  ] as const;
  const invalid = measurements.find(([, value]) => typeof value !== 'number' || !Number.isFinite(value) || value < 0);
  if (invalid) return `${invalid[0]} phải là số không âm.`;
  if (!Number.isInteger(form.weightGrams)) return 'Khối lượng phải là số nguyên không âm.';
  return null;
}

export function validateProductImage(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(extension) || (file.type && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
    return 'Chỉ hỗ trợ ảnh JPG, JPEG, PNG hoặc WEBP.';
  }
  if (file.size > 5 * 1024 * 1024) return 'Dung lượng ảnh tối đa là 5 MB.';
  return null;
}

export function flattenCategories(items: CategoryResponse[]): CategoryResponse[] {
  const result: CategoryResponse[] = [];
  const visit = (categories: CategoryResponse[], parentId?: string | null) => {
    categories.forEach((item) => {
      result.push({ ...item, parentId: item.parentId ?? parentId ?? null });
      if (item.children?.length) visit(item.children, item.id);
    });
  };
  visit(items);
  return result;
}

export function sortProductImages(images: ProductImageResponse[]): ProductImageResponse[] {
  return [...images].sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)) ||
    (a.sortOrder ?? a.displayOrder ?? 0) - (b.sortOrder ?? b.displayOrder ?? 0));
}

export const formatWarranty = (months?: number) => months === undefined ? '—' : `${months} tháng`;
export const formatCurrency = (value: number) => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0,
}).format(value);
