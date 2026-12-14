import type { ChatMessageResponse, ConversationResponse } from '../api/dto/chat.dto.ts';

export function sortConversations(items: ConversationResponse[]): ConversationResponse[] {
  return [...items].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export function mergeConversation(current: ConversationResponse | undefined, incoming: ConversationResponse): ConversationResponse {
  return !current || incoming.revision >= current.revision ? incoming : current;
}

export function mergeMessages(current: ChatMessageResponse[], incoming: ChatMessageResponse[]): ChatMessageResponse[] {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt));
}
