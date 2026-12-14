import { mergeConversation, sortConversations } from '../../../shared/chat/chatState';
import axios from 'axios';
import { apiError } from '../../../shared/components/adminDataUtils';
import type { ChatUpdate, ConversationResponse } from '../../../shared/api/dto/chat.dto';

export type ConversationFilter = 'ALL' | 'HUMAN_WAITING' | 'HUMAN_ACTIVE' | 'AI_AUTO' | 'UNREAD';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export const pageSize = 20;

export const modeLabels: Record<string, string> = {
  AI_AUTO: 'AI đang phụ trách',
  HUMAN_WAITING: 'Chờ hỗ trợ',
  HUMAN_ACTIVE: 'Đang hỗ trợ',
};

export const modeStyles: Record<string, string> = {
  AI_AUTO: 'bg-violet-50 text-violet-700 ring-violet-200',
  HUMAN_WAITING: 'bg-amber-50 text-amber-800 ring-amber-200',
  HUMAN_ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export const filters: Array<{ value: ConversationFilter; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'HUMAN_WAITING', label: 'Chờ hỗ trợ' },
  { value: 'HUMAN_ACTIVE', label: 'Đang hỗ trợ' },
  { value: 'AI_AUTO', label: 'AI phụ trách' },
  { value: 'UNREAD', label: 'Chưa đọc' },
];

export function isChatUpdate(value: unknown): value is ChatUpdate {
  return Boolean(value && typeof value === 'object' && 'conversation' in value && (value as ChatUpdate).conversation?.id);
}

export function upsertConversations(current: ConversationResponse[], incoming: ConversationResponse[]): ConversationResponse[] {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const item of incoming) byId.set(item.id, mergeConversation(byId.get(item.id), item));
  return sortConversations([...byId.values()]);
}

export function customerLabel({ customerName, customerId }: ConversationResponse): string {
  if (customerName?.trim()) return customerName.trim();
  return customerId.length > 12 ? `${customerId.slice(0, 8)}…${customerId.slice(-4)}` : customerId;
}

export function relativeDate(value: string): string {
  if (!value || Number.isNaN(Date.parse(value))) return '—';
  const elapsed = Math.max(0, Date.now() - Date.parse(value));
  if (elapsed < 60_000) return 'Vừa xong';
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)} phút`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)} giờ`;
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(value));
}

export function getChatError(error: unknown, fallback = 'Không thể thực hiện thao tác. Vui lòng thử lại.'): string {
  if (axios.isAxiosError<{ detail?: string; title?: string; message?: string; errors?: Record<string, string[]> }>(error)) {
    const status = error.response?.status;
    if (status === 403) return 'Tài khoản không có quyền truy cập hội thoại này.';
    if (status === 404) return 'Không tìm thấy hội thoại. Danh sách sẽ được làm mới.';
    if (status === 409) return 'Trạng thái hội thoại đã thay đổi. Đang đồng bộ lại.';
    const body = error.response?.data;
    return body?.detail || Object.values(body?.errors ?? {}).flat().join(' ') || body?.message || body?.title || apiError(error) || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export function connectionLabel(status: ConnectionStatus): string {
  if (status === 'connected') return 'Đã kết nối';
  if (status === 'reconnecting') return 'Đang kết nối lại';
  if (status === 'connecting') return 'Đang kết nối';
  return 'Mất kết nối';
}
