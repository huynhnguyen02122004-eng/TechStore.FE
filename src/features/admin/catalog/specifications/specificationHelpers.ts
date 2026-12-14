import axios from 'axios';
import type { ProductVariantResponse } from '../../../../shared/api/endpoints/catalogApi';

export const PAGE_SIZE = 20;

export const productPageSize = 10;

export interface SpecificationForm {
  specName: string;
  specValue: string;
  unit: string;
}

export const emptyForm: SpecificationForm = { specName: '', specValue: '', unit: '' };

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ detail?: string; message?: string; title?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.message || error.response?.data?.title ||
      'Yêu cầu chưa hoàn tất. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ.';
}

export function isConflict(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 409;
}

export function isInactive(variant: ProductVariantResponse): boolean {
  return variant.status?.toUpperCase() === 'INACTIVE';
}
