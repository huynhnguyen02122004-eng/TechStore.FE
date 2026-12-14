import { ReturnForm } from './components/ReturnForm';
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import { checkoutService } from '../../../shared/api/endpoints/checkoutApi';
import { EmptyState, ErrorState, LoadingState, Notice } from "../../../shared/components/AdminDataUI";
import { apiError } from '../../../shared/components/adminDataUtils';
import { canRequestReturn, CustomerReturnsLayout } from "../../returns";

function CreateContent() {
  const { orderId = '' } = useParams();
  const { request, accountId, enabled } = useAuthenticatedRequest();
  const [dismissedError, setDismissedError] = useState(0);
  const order = useQuery({ queryKey: ['return-order', accountId, orderId], queryFn: () => request((token) => checkoutService.getOrderById(token, orderId)), enabled: enabled && Boolean(orderId), retry: false });
  return <>
    <Link className="text-sm font-semibold text-blue-700 hover:underline" to={`/orders/${orderId}`}>← Chi tiết đơn hàng</Link>
    <header><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Hỗ trợ sau mua hàng</p><h1 className="mt-2 text-2xl font-extrabold">Yêu cầu trả hàng</h1><p className="mt-2 text-sm text-slate-600">{order.data ? `Đơn hàng #${order.data.orderCode || order.data.id}` : 'Chọn sản phẩm và cho chúng tôi biết lý do bạn muốn trả hàng.'}</p></header>
    {order.isPending ? <LoadingState /> : order.isError ? <ErrorState error={order.error} retry={() => void order.refetch()} /> : !canRequestReturn(order.data.status) ? <EmptyState title="Đơn hàng chưa thể yêu cầu trả hàng" description="Chỉ đơn hàng đã giao hoặc hoàn tất mới có thể tạo yêu cầu trả hàng." /> : !order.data.items?.length ? <EmptyState title="Chưa có thông tin sản phẩm" description="Vui lòng liên hệ cửa hàng để kiểm tra dữ liệu đơn hàng." /> : <ReturnForm key={order.data.id} order={order.data} />}
    {order.isError && dismissedError !== order.errorUpdatedAt && <Notice error message={apiError(order.error)} onClose={() => setDismissedError(order.errorUpdatedAt)} />}
  </>;
}

export function CreateReturnPage() {
  return <CustomerReturnsLayout><CreateContent /></CustomerReturnsLayout>;
}
