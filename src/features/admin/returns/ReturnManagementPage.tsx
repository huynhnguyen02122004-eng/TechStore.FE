import { ReturnList } from '../../returns';

export function ReturnManagementPage() {
  return <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-4 py-7 text-slate-900 sm:px-6 lg:px-8"><div className="mx-auto max-w-[1600px] space-y-6"><ReturnList admin /></div></main>;
}
