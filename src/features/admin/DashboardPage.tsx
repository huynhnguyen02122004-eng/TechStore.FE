import { useState } from 'react';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, LayoutDashboard, RefreshCw } from 'lucide-react';
import { useAuthenticatedRequest } from '../../shared/auth/useAuthenticatedRequest';
import { DateRangeForm } from './dashboard/DashboardUI';
import { DashboardOverview } from './dashboard/DashboardOverview';
import { BreakdownWidget, OrderStatusWidget, RevenueWidget } from './dashboard/DashboardCharts';
import { ProductRankingWidget } from './dashboard/ProductRankingWidget';
import { presetRange, rangeLabel, type DatePreset, type DateRange } from './dashboard/dashboardUtils';
import './dashboard/DashboardPage.css';

const presets: { value: DatePreset; label: string }[] = [
  { value: 'today', label: 'Hôm nay' },
  { value: 'week', label: '7 ngày qua' },
  { value: 'month', label: '30 ngày qua' },
  { value: 'year', label: 'Năm nay' },
];

export function DashboardPage() {
  const [range, setRange] = useState<DateRange>(() => presetRange('month'));
  const [preset, setPreset] = useState<DatePreset | 'custom'>('month');
  const [filterVersion, setFilterVersion] = useState(0);
  const { accountId } = useAuthenticatedRequest();
  const queryClient = useQueryClient();
  const queryKey = ['dashboard', accountId];
  const fetching = useIsFetching({ queryKey }) > 0;
  const applyRange = (next: DateRange, selected: DatePreset | 'custom') => {
    setRange(next);
    setPreset(selected);
    setFilterVersion((value) => value + 1);
  };

  return <main className="dashboard-page">
    <div className="dash-container">
      <header className="dash-page-heading"><div><p className="dash-eyebrow"><LayoutDashboard size={14} aria-hidden="true" />TỔNG QUAN KINH DOANH</p><h1>Bảng điều khiển</h1><p>Mọi chỉ số quan trọng, trong một góc nhìn.</p></div><button type="button" className="dash-button dash-refresh" disabled={fetching} onClick={() => void queryClient.invalidateQueries({ queryKey })}><RefreshCw size={16} className={fetching ? 'dash-spin' : ''} aria-hidden="true" />{fetching ? 'Đang cập nhật' : 'Làm mới dữ liệu'}</button></header>

      <section className="dash-global-filter" aria-label="Bộ lọc thời gian chung">
        <div className="dash-filter-top"><div className="dash-filter-caption"><CalendarDays size={18} aria-hidden="true" /><div><strong>Thời gian báo cáo</strong><span>{rangeLabel(range)} · Giờ Việt Nam (UTC+7)</span></div></div><div className="dash-presets" role="group" aria-label="Khoảng thời gian nhanh">{presets.map((item) => <button key={item.value} type="button" aria-pressed={preset === item.value} onClick={() => applyRange(presetRange(item.value), item.value)}>{item.label}</button>)}<button type="button" aria-pressed={preset === 'custom'} onClick={() => setPreset('custom')}>Tùy chọn</button></div></div>
        {preset === 'custom' && <div className="dash-custom-filter"><DateRangeForm key={`${range.from}:${range.to}`} value={range} onChange={(next) => applyRange(next, 'custom')} /></div>}
        <p className="dash-filter-hint">Áp dụng cho toàn bộ báo cáo. Bạn có thể chọn khoảng ngày riêng trong từng biểu đồ và bảng.</p>
      </section>

      <div className="dash-content" key={`${accountId}:${filterVersion}`}>
        <DashboardOverview range={range} />
        <div className="dash-charts-main"><RevenueWidget globalRange={range} /><OrderStatusWidget globalRange={range} /></div>
        <div className="dash-two-columns"><BreakdownWidget globalRange={range} type="category" /><BreakdownWidget globalRange={range} type="brand" /></div>
        <div className="dash-section-label dash-ranking-heading"><div><h2>Hiệu quả sản phẩm</h2><span>Hiểu sản phẩm đang bán tốt và hàng hóa cần được chú ý.</span></div></div>
        <div className="dash-two-columns dash-rankings"><ProductRankingWidget globalRange={range} type="top" /><ProductRankingWidget globalRange={range} type="least" /></div>
      </div>
      <footer className="dash-page-footer">TechStore Analytics<span>Doanh thu được ghi nhận theo số tiền đã thu.</span></footer>
    </div>
  </main>;
}
