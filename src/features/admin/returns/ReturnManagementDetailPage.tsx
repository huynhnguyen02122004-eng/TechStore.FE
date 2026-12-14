import { ActionDialog } from './components/ReturnActionDialog';
import { actionInfo, type ActionSubmission } from './returnActionPresentation';
import { useStaffAccess } from '../../../shared/auth/useStaffAccess';
import { useRef, useState } from "react";
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import { returnsApi } from '../../../shared/api/endpoints/returnsApi';
import { ErrorState, LoadingState, Notice, panelClass, primaryClass, secondaryClass } from "../../../shared/components/AdminDataUI";
import { apiError } from '../../../shared/components/adminDataUtils';
import { returnActions, ReturnDetails, type ReturnAction } from "../../returns";

export function ReturnManagementDetailPage() {
  const { canManage } = useStaffAccess();
  const { id = '' } = useParams();
  const { request, accountId, enabled, isCurrentSession } = useAuthenticatedRequest();
  const client = useQueryClient();
  const [dialog, setDialog] = useState<ReturnAction | null>(null);
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(null);
  const [dismissedError, setDismissedError] = useState(0);
  const submitting = useRef(false);
  const detailKey = ['return', accountId, id];
  const detail = useQuery({ queryKey: detailKey, queryFn: () => request((token) => returnsApi.get(token, id)), enabled: enabled && Boolean(id), retry: false, refetchOnWindowFocus: !dialog });
  const actions = detail.data ? returnActions[detail.data.status].filter((action) => canManage || action === 'markReturning' || action === 'receive') : [];
  const mutation = useMutation({
    mutationFn: (submission: ActionSubmission) => {
      if (!detail.data || !actions.includes(submission.type)) throw new Error('Trạng thái hiện tại không cho phép thao tác này. Vui lòng tải lại phiếu.');
      return request((token) => {
        switch (submission.type) {
          case 'approve': return returnsApi.approve(token, id);
          case 'reject': return returnsApi.reject(token, id, { rejectionReason: submission.rejectionReason || null });
          case 'markReturning': return returnsApi.markReturning(token, id);
          case 'receive':
            if (!submission.receive) throw new Error('Vui lòng kiểm tra đầy đủ các sản phẩm trước khi nhận hàng.');
            return returnsApi.receive(token, id, submission.receive);
          case 'complete': return returnsApi.complete(token, id);
        }
      });
    },
    onSuccess: (updated, submission) => { if (!isCurrentSession()) return;
      client.setQueryData(detailKey, updated);
      void client.invalidateQueries({ queryKey: ['returns'] });
      if (submission.type === 'receive') void client.invalidateQueries({ queryKey: ['inventory'] });
      setDialog(null);
      setNotice({ message: `${actionInfo[submission.type].label} thành công.` });
    },
    onError: (error) => {
      setNotice({ message: apiError(error), error: true });
      if (axios.isAxiosError(error) && [404, 409].includes(error.response?.status ?? 0)) {
        setDialog(null);
        void client.invalidateQueries({ queryKey: detailKey });
        void client.invalidateQueries({ queryKey: ['returns'] });
      }
    },
    onSettled: () => { submitting.current = false; },
  });
  const submit = (submission: ActionSubmission) => {
    if (submitting.current) return;
    submitting.current = true;
    setNotice(null);
    mutation.mutate(submission);
  };

  return <main className="min-h-[calc(100vh-68px)] bg-[#f5f7fb] px-4 py-7 text-slate-900 sm:px-6 lg:px-8"><div className="mx-auto max-w-[1500px] space-y-6">
    <Link to="/admin/returns" className="inline-block text-sm font-semibold text-blue-700 hover:underline">← Danh sách phiếu trả hàng</Link>
    {detail.isPending ? <LoadingState /> : detail.isError ? <ErrorState error={detail.error} retry={() => void detail.refetch()} /> : <ReturnDetails detail={detail.data} admin>
      {actions.length > 0 && <section className={`${panelClass} p-5`}><h2 className="font-bold">Xử lý yêu cầu</h2><p className="mt-2 text-sm leading-6 text-slate-600">Thao tác khả dụng theo trạng thái hiện tại của phiếu.</p><div className="mt-4 space-y-3">{actions.map((type) => {
        const info = actionInfo[type];
        const Icon = info.icon;
        return <button key={type} type="button" disabled={mutation.isPending || detail.isFetching} className={`${type === 'reject' ? `${secondaryClass} !text-red-700` : primaryClass} w-full !py-3`} onClick={() => { mutation.reset(); setNotice(null); setDialog(type); }}><Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{info.label}</button>;
      })}</div></section>}
    </ReturnDetails>}
  </div>
    {dialog && detail.data && !detail.isError && <ActionDialog key={`${id}-${dialog}`} type={dialog} detail={detail.data} busy={mutation.isPending} error={mutation.error} notice={notice?.error ? notice.message : null} onDismissNotice={() => setNotice(null)} onClose={() => setDialog(null)} onSubmit={submit} />}
    {!dialog && notice && <Notice {...notice} onClose={() => setNotice(null)} />}
    {!notice && detail.isError && dismissedError !== detail.errorUpdatedAt && <Notice error message={apiError(detail.error)} onClose={() => setDismissedError(detail.errorUpdatedAt)} />}
  </main>;
}
