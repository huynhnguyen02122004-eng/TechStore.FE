import type { ReturnStatus } from '../../shared/api/dto/returns.dto';
import { returnStatusPresentation } from '../../shared/utils/statusMapper.ts';

export const returnStatuses: Record<ReturnStatus, { label: string; style: string; description: string }> = {
  Requested: { ...returnStatusPresentation.Requested, description: 'Yêu cầu đã được gửi và đang chờ cửa hàng xem xét.' },
  Approved: { ...returnStatusPresentation.Approved, description: 'Yêu cầu đã được duyệt. Vui lòng liên hệ cửa hàng để được hướng dẫn gửi trả hàng.' },
  Returning: { ...returnStatusPresentation.Returning, description: 'Hàng trả đang được vận chuyển về cửa hàng.' },
  Received: { ...returnStatusPresentation.Received, description: 'Cửa hàng đã nhận hàng, kiểm tra tình trạng và ghi nhận số lượng nhập lại kho.' },
  Completed: { ...returnStatusPresentation.Completed, description: 'Phiếu trả hàng đã hoàn tất xử lý.' },
  Rejected: { ...returnStatusPresentation.Rejected, description: 'Yêu cầu trả hàng chưa được chấp nhận. Vui lòng xem lý do bên dưới.' },
};

export const returnConditions = { SEALED: 'Nguyên seal', OPENED: 'Đã mở hộp', DEFECTIVE: 'Bị lỗi', DAMAGED: 'Hư hỏng' };
export const conditionLabel = (value: string) => returnConditions[value as keyof typeof returnConditions] || value;
export const returnMoney = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
export const canRequestReturn = (status?: string) => status === 'Delivered' || status === 'Completed';
export const validQuantity = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max;
export const validCondition = (value: string) => value.trim().length >= 1 && value.trim().length <= 50;

export type ReturnAction = 'approve' | 'reject' | 'markReturning' | 'receive' | 'complete';
export const returnActions: Record<ReturnStatus, ReturnAction[]> = {
  Requested: ['approve', 'reject'], Approved: ['markReturning', 'receive'], Returning: ['receive'],
  Received: ['complete'], Completed: [], Rejected: [],
};

// Date inputs represent the user's local calendar days; include the full end day.
export function returnDateBoundary(value: string, end: boolean) {
  if (!value) return undefined;
  const date = new Date(`${value}T${end ? '23:59:59.999' : '00:00:00.000'}`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}
