import { CheckCircle2, ClipboardList, XCircle } from "lucide-react";
import type { GoodsReceiptStatus } from "../../../../shared/api/dto/goodsReceipts.dto";
import { receiptStatuses } from "../receiptHelpers";

export function ReceiptBadge({ status }: { status: GoodsReceiptStatus }) {
  const info = receiptStatuses[status];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset ${info.style}`}>{status === 'Completed' ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : status === 'Cancelled' ? <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> : <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />}{info.label}</span>;
}
