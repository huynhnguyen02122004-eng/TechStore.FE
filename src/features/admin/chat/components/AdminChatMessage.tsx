import { ImageOff } from 'lucide-react';
import type { ChatMessageResponse } from '../../../../shared/api/dto/chat.dto';

function safeCloudinaryUrl(value: string | null): string | null {
  if (!value || value.length > 1000) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com' ? url.toString() : null;
  } catch {
    return null;
  }
}

function localDate(value: string): string {
  if (!value || Number.isNaN(Date.parse(value))) return '—';
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function MessageBubble({ message }: { message: ChatMessageResponse }) {
  const role = message.senderRole.toUpperCase();
  const system = role === 'SYSTEM';
  const customer = role === 'CUSTOMER';
  const roleLabel = role === 'AI' ? 'Trợ lý AI' : role === 'ADMIN' ? 'Tư vấn viên' : role === 'CUSTOMER' ? 'Khách hàng' : 'Thông báo hệ thống';
  const imageUrl = safeCloudinaryUrl(message.attachmentUrl);
  if (system) {
    return (
      <article className="mx-auto max-w-[90%] rounded-xl border border-slate-200 bg-white px-4 py-3 text-center shadow-sm">
        <p className="whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">{message.content || 'Thông báo hệ thống'}</p>
        {message.productVariantId && <p className="mt-2 break-all text-[11px] text-slate-500">Biến thể: {message.productVariantId}</p>}
        {message.attachmentUrl && <MessageAttachment url={imageUrl} />}
        <time dateTime={message.sentAt} className="mt-2 block text-[10px] text-slate-400">{localDate(message.sentAt)}</time>
      </article>
    );
  }
  return (
    <article className={`flex w-full ${customer ? 'justify-start' : 'justify-end'}`}>
      <div className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[78%] ${customer ? 'rounded-tl-sm border border-slate-200 bg-white text-slate-800' : 'rounded-tr-sm bg-blue-600 text-white'}`}>
        <p className={`mb-1.5 text-[10px] font-bold ${customer ? 'text-slate-500' : 'text-blue-100'}`}>{roleLabel}</p>
        {message.content && <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.content}</p>}
        {message.productVariantId && (
          <div className={`mt-2 rounded-lg p-2 text-xs ${customer ? 'bg-slate-50 text-slate-700' : 'bg-blue-700/70 text-blue-50'}`}>
            <span className="block font-semibold">Sản phẩm được hỏi</span>
            <span className="mt-1 block break-all">{message.productVariantId}</span>
          </div>
        )}
        {message.attachmentUrl && <MessageAttachment url={imageUrl} />}
        <time dateTime={message.sentAt} className={`mt-2 block text-right text-[10px] ${customer ? 'text-slate-400' : 'text-blue-100'}`}>{localDate(message.sentAt)}</time>
      </div>
    </article>
  );
}

function MessageAttachment({ url }: { url: string | null }) {
  return url
    ? <a href={url} target="_blank" rel="noreferrer" className="mt-2 block overflow-hidden rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"><img src={url} alt="Ảnh đính kèm trong hội thoại" loading="lazy" className="max-h-64 max-w-full object-contain" /></a>
    : <span className="mt-2 inline-flex items-center gap-1 text-xs opacity-80"><ImageOff className="h-4 w-4" aria-hidden="true" />Ảnh đính kèm không hợp lệ</span>;
}
