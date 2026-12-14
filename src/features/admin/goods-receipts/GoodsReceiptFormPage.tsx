import { ReceiptForm } from './components/ReceiptForm';
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import { goodsReceiptsApi } from '../../../shared/api/endpoints/goodsReceiptsApi';
import { ErrorState, LoadingState, panelClass, secondaryClass } from "../../../shared/components/AdminDataUI";

export function GoodsReceiptFormPage() {
  const { id } = useParams();
  const { request, accountId, enabled } = useAuthenticatedRequest();
  const receipt = useQuery({ queryKey: ['goods-receipt', accountId, id], queryFn: () => request((token) => goodsReceiptsApi.get(token, id!)), enabled: enabled && Boolean(id), retry: false, refetchOnWindowFocus: false });
  return <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-4 py-7 text-slate-900 sm:px-6 lg:px-8"><div className="mx-auto max-w-[1500px] space-y-6"><header><Link to="/admin/goods-receipts" className="text-sm font-semibold text-blue-700 hover:underline">Danh sách phiếu nhập</Link><h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">{id ? `Chỉnh sửa ${receipt.data?.receiptCode ?? 'phiếu nháp'}` : 'Tạo phiếu nhập kho'}</h1><p className="mt-2 text-sm leading-6 text-slate-600">Chọn nhà cung cấp và nhập số lượng, giá vốn cho từng mặt hàng.</p></header>{id && receipt.isPending ? <LoadingState /> : id && receipt.isError ? <ErrorState error={receipt.error} retry={() => void receipt.refetch()} /> : id && receipt.data?.status !== 'Draft' ? <div className={`${panelClass} space-y-4 p-6`}><p role="alert">Phiếu đã hoàn thành hoặc đã hủy, không thể chỉnh sửa.</p><Link to={`/admin/goods-receipts/${id}`} className={secondaryClass}>Xem chi tiết phiếu</Link></div> : <ReceiptForm key={id || 'create'} receipt={id ? receipt.data : undefined} />}</div></main>;
}
