export function InlineChatError({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs leading-5 text-red-800">
      <span>{message}</span>
      {retry && <button type="button" onClick={retry} className="shrink-0 font-semibold underline underline-offset-4">Thử lại</button>}
    </div>
  );
}
