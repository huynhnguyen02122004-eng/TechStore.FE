import type { DashboardDateQuery } from '../../../shared/api/dto/dashboard.dto';
import { getOrderStatusKey, getOrderStatusLabel } from '../../../shared/utils/statusMapper.ts';

export interface DateRange { from: string; to: string }
export type DatePreset = 'today' | 'week' | 'month' | 'year';

const numberFormat = new Intl.NumberFormat('vi-VN');
const currencyFormat = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const compactFormat = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });
export const formatNumber = (value: number) => numberFormat.format(value);
export const formatCurrency = (value: number) => currencyFormat.format(value);
export const formatCompact = (value: number) => compactFormat.format(value);
export const formatPercent = (value: number) => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value)}%`;

// Calendar boundaries are always Vietnam time, regardless of the browser timezone.
export function presetRange(preset: DatePreset, now = new Date()): DateRange {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)!.value;
  const to = `${part('year')}-${part('month')}-${part('day')}`;
  const start = new Date(`${to}T00:00:00Z`);
  if (preset === 'week') start.setUTCDate(start.getUTCDate() - 6);
  if (preset === 'month') start.setUTCDate(start.getUTCDate() - 29);
  if (preset === 'year') start.setUTCMonth(0, 1);
  return { from: start.toISOString().slice(0, 10), to };
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export const validRange = (range: DateRange) => validDate(range.from) && validDate(range.to) && range.from <= range.to;

export function dateQuery(range: DateRange): DashboardDateQuery {
  if (!validRange(range)) throw new Error('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.');
  return { fromDate: `${range.from}T00:00:00+07:00`, toDate: `${range.to}T23:59:59.9999999+07:00` };
}

export function rangeLabel(range: DateRange) {
  const format = (date: string) => date.split('-').reverse().join('/');
  return `${format(range.from)} – ${format(range.to)}`;
}

export function periodLabel(period: string) {
  const parts = period.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : parts.length === 2 ? `${parts[1]}/${parts[0]}` : period;
}

const statusColors: Record<string, string> = {
  PENDINGPAYMENT: '#d97706',
  CONFIRMED: '#2563eb',
  PACKING: '#2563eb',
  READYTOSHIP: '#2563eb',
  SHIPPED: '#4f46e5',
  DELIVERED: '#059669',
  COMPLETED: '#047857',
  CANCELLED: '#e11d48',
  DELIVERYFAILED: '#dc2626',
  RETURNING: '#d97706',
  RETURNED: '#64748b',
  REFUNDED: '#9333ea',
};

export const statusInfo = (status: string) => {
  const label = getOrderStatusLabel(status);
  return {
    label: label === 'Trạng thái chưa được hỗ trợ' ? status || 'Chưa cập nhật' : label,
    color: statusColors[getOrderStatusKey(status)] ?? '#64748b',
  };
};
