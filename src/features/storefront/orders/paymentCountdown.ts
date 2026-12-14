import { getOrderStatusKey } from '../../../shared/utils/statusMapper';

export const getPaymentTimeRemainingSeconds = (paymentExpiresAt?: string, now = Date.now()) => {
  const expiresAt = Date.parse(paymentExpiresAt ?? '');
  if (!Number.isFinite(expiresAt)) return null;
  return Math.max(0, Math.ceil((expiresAt - now) / 1000));
};

export const formatPaymentCountdown = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
};

export const isPaymentPending = (status?: string | number) =>
  getOrderStatusKey(status) === 'PENDINGPAYMENT';
