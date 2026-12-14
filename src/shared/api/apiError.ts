import axios from 'axios';

export function getApiError(error: unknown): string {
  if (axios.isAxiosError<{ detail?: string; message?: string; title?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.message || error.response?.data?.title ||
      'Yêu cầu chưa hoàn tất. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ.';
}

export function getImageUploadError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    if (error.response?.status === 403) return 'Tài khoản không có quyền tải ảnh sản phẩm.';
    if (error.response?.status === 404) return 'Không tìm thấy sản phẩm hoặc biến thể được chọn.';
  }
  return getApiError(error);
}
