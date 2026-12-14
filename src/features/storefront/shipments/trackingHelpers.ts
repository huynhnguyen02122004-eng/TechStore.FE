import axios from 'axios';
import type { ShipmentDetailsResponse, ShipmentStatusHistoryResponse } from '../../../shared/api/endpoints/checkoutApi';
import { getShipmentStatusLabel } from "../../../shared/utils/statusMapper";

export const formatStatus = (status?: string) => {
  if (!status) return 'Chưa cập nhật';
  const label = getShipmentStatusLabel(status);
  return label === status ? status.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ') : label;
};

export const formatDate = (value?: string) => {
  if (!value) return 'Chưa cập nhật';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Chưa cập nhật'
    : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const getApiError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.message || 'Không thể tra cứu vận đơn. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Không thể tra cứu vận đơn. Vui lòng thử lại.';
};

export const getShipmentError = (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 404) {
    return 'Không tìm thấy mã vận đơn. Vui lòng kiểm tra lại mã và thử lại.';
  }
  return getApiError(error);
};

export const shipmentDate = (shipment: ShipmentDetailsResponse) =>
  shipment.expectedDeliveryDate ??
  shipment.estimatedDeliveryDate ??
  shipment.expectedDeliveryAt;

export const historyDate = (history: ShipmentStatusHistoryResponse) =>
  history.occurredAt ?? history.createdAt ?? history.timestamp;

export const historyStatus = (history: ShipmentStatusHistoryResponse) =>
  history.internalStatus ?? history.status ?? history.providerStatus;
