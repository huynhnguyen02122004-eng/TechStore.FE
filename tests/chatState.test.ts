import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeConversation, mergeMessages, sortConversations } from '../src/shared/chat/chatState.ts';
import type { ChatMessageResponse, ConversationResponse } from '../src/shared/api/dto/chat.dto.ts';

const conversation: ConversationResponse = {
  id: 'conversation', customerId: 'customer', customerName: 'Customer', mode: 'HUMAN_ACTIVE',
  lastMessage: null, isReadByAdmin: true, updatedAt: '2026-12-13T08:00:00Z', revision: 3,
};
const message: ChatMessageResponse = {
  id: 'message', conversationId: conversation.id, senderId: 'customer', senderRole: 'CUSTOMER',
  content: 'Question', productVariantId: null, attachmentUrl: null, sentAt: '2026-12-13T08:00:00Z',
};

test('late realtime revisions cannot revert human support mode or shared read state', () => {
  const late = { ...conversation, mode: 'AI_AUTO', isReadByAdmin: false, revision: 2 };
  assert.equal(mergeConversation(conversation, late), conversation);
  const equalRevision = { ...conversation, lastMessage: 'Updated snapshot' };
  assert.equal(mergeConversation(conversation, equalRevision), equalRevision);
  assert.equal(mergeConversation(undefined, late), late);
});

test('reconnect and paged history deduplicate IDs, retain sender/context, and sort old to new', () => {
  const old = { ...message, id: 'old', sentAt: '2026-12-13T07:00:00Z' };
  const reply = { ...message, id: 'reply', senderRole: 'AI', content: 'Answer', sentAt: '2026-12-13T09:00:00Z' };
  const incoming = { ...message, content: 'Server snapshot', productVariantId: 'variant' };
  const current = [message, reply];
  const merged = mergeMessages(current, [old, incoming, reply]);
  assert.deepEqual(merged.map((item) => item.id), ['old', 'message', 'reply']);
  assert.equal(merged[1], incoming);
  assert.equal(merged[2].senderRole, 'AI');
  assert.equal(current[0].content, 'Question');
});

test('conversation ordering uses latest update without mutating the current list', () => {
  const newer = { ...conversation, id: 'newer', updatedAt: '2026-12-13T09:00:00Z' };
  const current = [conversation, newer];
  assert.deepEqual(sortConversations(current).map((item) => item.id), ['newer', 'conversation']);
  assert.equal(current[0], conversation);
});
