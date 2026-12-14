import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';
import { returnsApi } from '../../../shared/api/endpoints/returnsApi';
import { ErrorState, LoadingState, Notice } from '../../../shared/components/AdminDataUI';
import { apiError } from '../../../shared/components/adminDataUtils';
import { CustomerReturnsLayout, ReturnDetails } from '../../returns';

function Detail() {
  const { id = '' } = useParams();
  const { request, accountId, enabled } = useAuthenticatedRequest();
  const [dismissedError, setDismissedError] = useState(0);
  const detail = useQuery({ queryKey: ['return', accountId, id], queryFn: () => request((token) => returnsApi.get(token, id)), enabled: enabled && Boolean(id), retry: false });
  return <>
    <Link to="/profile/returns" className="inline-block text-sm font-semibold text-blue-700 hover:underline">← Yêu cầu trả hàng của tôi</Link>
    {detail.isPending ? <LoadingState /> : detail.isError ? <ErrorState error={detail.error} retry={() => void detail.refetch()} /> : <ReturnDetails detail={detail.data} />}
    {detail.isError && dismissedError !== detail.errorUpdatedAt && <Notice error message={apiError(detail.error)} onClose={() => setDismissedError(detail.errorUpdatedAt)} />}
  </>;
}

export function ReturnDetailPage() {
  return <CustomerReturnsLayout><Detail /></CustomerReturnsLayout>;
}
