import axios from 'axios';
import { clearAuthSession } from '../../auth/authSession';
import { isUnauthorized, retryWithRefreshedSession } from '../../auth/authenticatedRequest';
import { httpClient } from '../httpClient';
import type {
  ChatMessageResponse,
  ChatPagedResult,
  ChatUpdate,
  ConversationResponse,
  SendChatMessageRequest,
} from '../dto/chat.dto';

const conversationsPath = '/chat/conversations';

async function requestWithAuth<T>(token: string, request: (accessToken: string) => Promise<T>): Promise<T> {
  try {
    return await retryWithRefreshedSession(token, request);
  } catch (error) {
    if (isUnauthorized(error)) clearAuthSession();
    throw error;
  }
}

const withToken = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export const adminChatApi = {
  listConversations: async (token: string, pageNumber = 1, pageSize = 20) => {
    const { data } = await httpClient.get<ChatPagedResult<ConversationResponse>>(conversationsPath, {
      ...withToken(token),
      params: {
        pageNumber: Math.max(1, pageNumber),
        pageSize: Math.min(100, Math.max(1, pageSize)),
      },
    });
    return data;
  },

  getConversation: async (token: string, conversationId: string) => {
    const { data } = await httpClient.get<ConversationResponse>(
      `${conversationsPath}/${encodeURIComponent(conversationId)}`,
      withToken(token),
    );
    return data;
  },

  getMessages: async (token: string, conversationId: string, pageNumber = 1, pageSize = 20) => {
    const { data } = await httpClient.get<ChatPagedResult<ChatMessageResponse>>(
      `${conversationsPath}/${encodeURIComponent(conversationId)}/messages`,
      { ...withToken(token), params: { pageNumber: Math.max(1, pageNumber), pageSize: Math.min(100, Math.max(1, pageSize)) } },
    );
    return data;
  },

  sendMessage: async (token: string, conversationId: string, request: SendChatMessageRequest) => {
    const { data } = await httpClient.post<ChatUpdate>(
      `${conversationsPath}/${encodeURIComponent(conversationId)}/messages`,
      request,
      withToken(token),
    );
    return data;
  },

  beginHumanSupport: async (token: string, conversationId: string) => {
    const { data } = await httpClient.post<ChatUpdate>(
      `${conversationsPath}/${encodeURIComponent(conversationId)}/begin-human-support`,
      undefined,
      withToken(token),
    );
    return data;
  },

  endHumanSupport: async (token: string, conversationId: string) => {
    const { data } = await httpClient.post<ChatUpdate>(
      `${conversationsPath}/${encodeURIComponent(conversationId)}/end-human-support`,
      undefined,
      withToken(token),
    );
    return data;
  },

  markRead: async (token: string, conversationId: string) => {
    const { data } = await httpClient.post<ChatUpdate>(
      `${conversationsPath}/${encodeURIComponent(conversationId)}/read`,
      undefined,
      withToken(token),
    );
    return data;
  },
};

export const chatService = {
  listConversations: (token: string, pageNumber = 1, pageSize = 20) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.get<ChatPagedResult<ConversationResponse>>(conversationsPath, {
        ...withToken(accessToken),
        params: {
          pageNumber: Math.max(1, pageNumber),
          pageSize: Math.min(100, Math.max(1, pageSize)),
        },
      });
      return data;
    }),

  getConversation: (token: string, conversationId: string) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.get<ConversationResponse>(
        `${conversationsPath}/${encodeURIComponent(conversationId)}`,
        withToken(accessToken),
      );
      return data;
    }),

  getMessages: (token: string, conversationId: string, pageNumber = 1, pageSize = 20) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.get<ChatPagedResult<ChatMessageResponse>>(
        `${conversationsPath}/${encodeURIComponent(conversationId)}/messages`,
        { ...withToken(accessToken), params: { pageNumber, pageSize } },
      );
      return data;
    }),

  createConversation: (token: string) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.post<ConversationResponse>(
        conversationsPath,
        undefined,
        withToken(accessToken),
      );
      return data;
    }),

  sendMessage: (token: string, conversationId: string, request: SendChatMessageRequest) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.post<ChatUpdate>(
        `${conversationsPath}/${encodeURIComponent(conversationId)}/messages`,
        request,
        withToken(accessToken),
      );
      return data;
    }),

  requestHuman: (token: string, conversationId: string) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.post<ChatUpdate>(
        `${conversationsPath}/${encodeURIComponent(conversationId)}/request-human`,
        undefined,
        withToken(accessToken),
      );
      return data;
    }),

  beginHumanSupport: (token: string, conversationId: string) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.post<ChatUpdate>(
        `${conversationsPath}/${encodeURIComponent(conversationId)}/begin-human-support`,
        undefined,
        withToken(accessToken),
      );
      return data;
    }),

  endHumanSupport: (token: string, conversationId: string) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.post<ChatUpdate>(
        `${conversationsPath}/${encodeURIComponent(conversationId)}/end-human-support`,
        undefined,
        withToken(accessToken),
      );
      return data;
    }),

  markRead: (token: string, conversationId: string) =>
    requestWithAuth(token, async (accessToken) => {
      const { data } = await httpClient.post<ChatUpdate>(
        `${conversationsPath}/${encodeURIComponent(conversationId)}/read`,
        undefined,
        withToken(accessToken),
      );
      return data;
    }),
};

export function getChatProblemMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;
  const status = error.response?.status;
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Tài khoản không có quyền truy cập hội thoại này.';
  if (status === 404) return 'Không tìm thấy hội thoại. Vui lòng tải lại danh sách.';
  if (status === 409) return 'Trạng thái hội thoại đã thay đổi. Đang tải lại dữ liệu mới nhất.';

  const data = error.response?.data;
  if (data && typeof data === 'object') {
    const problem = data as {
      detail?: unknown;
      title?: unknown;
      message?: unknown;
      errors?: Record<string, unknown>;
    };
    if (typeof problem.detail === 'string' && problem.detail.trim()) return problem.detail;
    if (typeof problem.message === 'string' && problem.message.trim()) return problem.message;
    if (typeof problem.title === 'string' && problem.title.trim()) return problem.title;
    for (const value of Object.values(problem.errors ?? {})) {
      if (typeof value === 'string' && value.trim()) return value;
      if (Array.isArray(value)) {
        const firstMessage = value.find((item) => typeof item === 'string' && item.trim());
        if (typeof firstMessage === 'string') return firstMessage;
      }
    }
  }
  if (!error.response) return 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng.';
  return fallback;
}
