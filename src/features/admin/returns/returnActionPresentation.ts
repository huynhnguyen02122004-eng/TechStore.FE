import { CheckCircle2, PackageCheck, Truck, XCircle } from 'lucide-react';
import type { ReceiveReturnRequest } from "../../../shared/api/dto/returns.dto";
import type { ReturnAction } from '../../returns';

export const actionInfo = {
  approve: { label: 'Duyệt yêu cầu', description: 'Xác nhận chấp thuận yêu cầu trả hàng của khách. Phiếu sẽ chuyển sang trạng thái đã duyệt.', icon: CheckCircle2 },
  reject: { label: 'Từ chối yêu cầu', description: 'Lý do sẽ được hiển thị cho khách hàng. Bạn có thể để trống, nhưng nên giải thích để khách biết cách xử lý.', icon: XCircle },
  markReturning: { label: 'Đánh dấu đang hoàn hàng', description: 'Xác nhận hàng trả đang được khách hàng hoặc đơn vị vận chuyển gửi về cửa hàng.', icon: Truck },
  receive: { label: 'Xác nhận nhận hàng & kiểm kho', description: 'Kiểm tra từng sản phẩm thực nhận. Chỉ nhập lại kho số lượng đạt yêu cầu; sản phẩm không nhập kho giữ số lượng bằng 0.', icon: PackageCheck },
  complete: { label: 'Hoàn tất phiếu trả hàng', description: 'Xác nhận đã hoàn thành việc xử lý phiếu trả hàng này.', icon: CheckCircle2 },
};

export type ActionSubmission = { type: ReturnAction; rejectionReason?: string; receive?: ReceiveReturnRequest };
