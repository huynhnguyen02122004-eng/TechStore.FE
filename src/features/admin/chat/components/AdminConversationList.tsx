import {
  type ConversationFilter,
  modeLabels,
  modeStyles,
  filters,
  customerLabel,
  relativeDate,
} from '../adminChatHelpers';
import { InlineChatError } from './InlineChatError';
import { Circle, LoaderCircle, Search, UserRound } from 'lucide-react';
import { EmptyState, LoadingState, fieldClass } from '../../../../shared/components/AdminDataUI';
import type { ConversationResponse } from '../../../../shared/api/dto/chat.dto';

interface Props {
  activeId: string | null;
  conversations: ConversationResponse[];
  search: string;
  setSearch: (value: string) => void;
  filter: ConversationFilter;
  setFilter: (value: ConversationFilter) => void;
  isLoadingList: boolean;
  listError: string | null;
  refreshList: (reset?: boolean) => Promise<void>;
  visibleConversations: ConversationResponse[];
  openConversation: (conversation: ConversationResponse) => Promise<void>;
  hasNextPage: boolean;
  isLoadingMore: boolean;
  loadMoreConversations: () => Promise<void>;
}

export function AdminConversationList({
  activeId,
  conversations,
  search,
  setSearch,
  filter,
  setFilter,
  isLoadingList,
  listError,
  refreshList,
  visibleConversations,
  openConversation,
  hasNextPage,
  isLoadingMore,
  loadMoreConversations,
}: Props) {
  return (
    <aside className={`min-h-[560px] flex-col border-r border-slate-200 bg-white ${activeId ? 'hidden lg:flex' : 'flex'}`} aria-label="Danh sách hội thoại">
      <div className="border-b border-slate-100 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Hội thoại</h2>
          <span className="text-xs text-slate-500">{conversations.length} hội thoại đã tải</span>
        </div>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} className={`${fieldClass} !pl-9`} placeholder="Tìm trong hội thoại đã tải" aria-label="Tìm trong hội thoại đã tải" />
        </label>
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Lọc hội thoại">
          {filters.map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${filter === item.value ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoadingList && conversations.length === 0
          ? <LoadingState />
          : listError && conversations.length === 0
            ? <div className="p-4"><InlineChatError message={listError} retry={() => void refreshList(true)} /></div>
            : visibleConversations.length === 0
              ? <EmptyState title={search || filter !== 'ALL' ? 'Không có kết quả' : 'Chưa có hội thoại'} description="Thử đổi bộ lọc hoặc tải lại danh sách. Bộ lọc chỉ xét dữ liệu đã tải." />
              : visibleConversations.map((conversation) => {
                const selected = activeId === conversation.id;
                const title = customerLabel(conversation);
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => void openConversation(conversation)}
                    className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${selected ? 'bg-blue-50/80' : ''}`}
                    aria-current={selected ? 'true' : undefined}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900">{title}</span>
                        <span className="shrink-0 text-[11px] text-slate-400">{relativeDate(conversation.updatedAt)}</span>
                      </span>
                      <span className="mt-1 block truncate text-xs text-slate-500">{conversation.lastMessage || 'Chưa có tin nhắn'}</span>
                      <span className="mt-2 flex items-center justify-between gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${modeStyles[conversation.mode] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{modeLabels[conversation.mode] ?? conversation.mode}</span>
                        {!conversation.isReadByAdmin && <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700"><Circle className="h-2 w-2 fill-current" aria-hidden="true" />Chưa đọc</span>}
                      </span>
                    </span>
                  </button>
                );
              })}
        {listError && conversations.length > 0 && <p role="alert" className="px-4 py-3 text-xs text-red-700">{listError}</p>}
        {hasNextPage && (
          <button type="button" disabled={isLoadingMore} onClick={() => void loadMoreConversations()} className="flex min-h-12 w-full items-center justify-center gap-2 px-4 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60">
            {isLoadingMore && <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            {isLoadingMore ? 'Đang tải…' : 'Tải thêm hội thoại'}
          </button>
        )}
      </div>
    </aside>
  );
}
