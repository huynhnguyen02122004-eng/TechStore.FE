import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuthenticatedRequest } from '../../../../shared/auth/useAuthenticatedRequest';
import { suppliersApi } from '../../../../shared/api/endpoints/suppliersApi';
import { ErrorState, fieldClass } from '../../../../shared/components/AdminDataUI';

export function SupplierSelect({ value, onChange, activeOnly = false, currentName, disabled = false, onValidityChange }: { value: string; onChange: (id: string) => void; activeOnly?: boolean; currentName?: string; disabled?: boolean; onValidityChange?: (valid: boolean) => void }) {
  const { request, accountId, enabled } = useAuthenticatedRequest();
  const result = useQuery({
    queryKey: ['suppliers', accountId, 'options', activeOnly], enabled, retry: false,
    queryFn: async () => {
      const params = { pageSize: 100, status: activeOnly ? 'ACTIVE' as const : undefined, sortBy: 'name', isDescending: false };
      const first = await request((token) => suppliersApi.list(token, { ...params, pageNumber: 1 }));
      const items = [...first.items];
      for (let pageNumber = 2; pageNumber <= first.totalPages; pageNumber++) {
        const next = await request((token) => suppliersApi.list(token, { ...params, pageNumber }));
        items.push(...next.items);
      }
      return activeOnly ? items.filter((item) => item.status === 'ACTIVE') : items;
    },
  });
  const missing = Boolean(value && result.data && !result.data.some((supplier) => supplier.id === value));
  const valid = Boolean(!result.isError && result.data?.some((supplier) => supplier.id === value));
  useEffect(() => { onValidityChange?.(valid); }, [onValidityChange, valid]);
  return <div className="space-y-2">
    <select aria-label={activeOnly ? 'Nhà cung cấp đang hợp tác' : 'Lọc theo nhà cung cấp'} required={activeOnly} className={fieldClass} value={value} disabled={disabled || result.isPending || result.isError} onChange={(event) => onChange(event.target.value)}>
      <option value="">{result.isPending ? 'Đang tải nhà cung cấp…' : activeOnly ? 'Chọn nhà cung cấp' : 'Tất cả nhà cung cấp'}</option>
      {value && !result.data?.some((supplier) => supplier.id === value) && <option value={value} disabled>{currentName || 'Nhà cung cấp đã chọn'}{missing ? ' (không khả dụng)' : ''}</option>}
      {result.data?.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}{supplier.status === 'INACTIVE' ? ' · Ngưng hợp tác' : ''}</option>)}
    </select>
    {result.isError && <ErrorState error={result.error} retry={() => void result.refetch()} />}
    {activeOnly && missing && <p role="alert" className="text-sm text-red-700">Nhà cung cấp này không còn khả dụng. Vui lòng chọn nhà cung cấp khác.</p>}
    {activeOnly && result.data?.length === 0 && <p className="text-sm text-amber-800">Chưa có nhà cung cấp đang hợp tác. Hãy thêm hoặc khôi phục nhà cung cấp trước.</p>}
  </div>;
}
