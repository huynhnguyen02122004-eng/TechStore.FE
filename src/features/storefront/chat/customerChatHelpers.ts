import { mergeConversation, sortConversations } from '../../../shared/chat/chatState';
import axios from 'axios';
import { getCurrentAccessToken, getSavedUserProfile } from '../../../shared/auth/authSession';
import type { ConversationResponse } from '../../../shared/api/dto/chat.dto';

export const pageSize = 20;

export const messageLimit = 8000;

export const replyWaitMs = 30_000;

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export type WaitingReply = { conversationId: string; sentAt: number };

export function getCustomerId(): string | null {
  const token = getCurrentAccessToken();
  const roles = (getSavedUserProfile()?.roles ?? []).map((role) =>
    role.trim().toUpperCase().replace(/[\s-]+/g, '_'),
  );
  if (!token || !roles.includes('CUSTOMER') || roles.some((role) => ['OWNER', 'ADMIN', 'WAREHOUSE_STAFF'].includes(role))) return null;
  const profile = getSavedUserProfile();
  return profile?.id || profile?.email || 'customer';
}

export function getHubUrl(): string {
  const apiBase = import.meta.env.VITE_API_BASE_URL?.trim() || '/api/v1';
  return new URL('/hubs/chat', new URL(apiBase, window.location.origin)).toString();
}

export function mergeConversationIntoList(
  current: ConversationResponse[],
  incoming: ConversationResponse,
): ConversationResponse[] {
  const existing = current.find((conversation) => conversation.id === incoming.id);
  if (existing && incoming.revision < existing.revision) return current;
  return sortConversations([
    ...current.filter((conversation) => conversation.id !== incoming.id),
    mergeConversation(existing, incoming),
  ]);
}

export function describeConnection(status: ConnectionStatus) {
  switch (status) {
    case 'connected':
      return 'Đã kết nối';
    case 'connecting':
      return 'Đang kết nối';
    case 'reconnecting':
      return 'Đang kết nối lại';
    default:
      return 'Mất kết nối';
  }
}

export function isNetworkError(error: unknown) {
  return (axios.isAxiosError(error) && !error.response) || error instanceof TypeError;
}

export function isUnauthorizedHubError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /\b401\b|unauthorized/i.test(message);
}
