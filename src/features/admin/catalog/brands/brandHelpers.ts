import axios from 'axios';
import type { BrandMutation } from '../../../../shared/api/endpoints/catalogApi';

export const emptyBrand: BrandMutation = { name: '', logoUrl: '', status: 'ACTIVE' };

export const isValidLogoFile = (file: File) => /\.(jpe?g|png|webp)$/i.test(file.name) && file.size <= 5 * 1024 * 1024;

export const isValidLogoUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com' && value.length <= 1000;
  } catch {
    return false;
  }
};

export const getApiError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.message || 'Yêu cầu chưa hoàn tất. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ.';
};
