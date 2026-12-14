import { ArrowUpRight, Banknote, ClipboardList, PackagePlus, RotateCcw, ShoppingBag, Truck, UserPlus, Wallet, Warehouse } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../../../shared/api/endpoints/dashboardApi';
import { dateQuery, formatCurrency, formatNumber, type DateRange } from './dashboardUtils';
import { useDashboardQuery } from './useDashboardQuery';
import { QueryContent } from './DashboardUI';

export function DashboardOverview({ range }: { range: DateRange }) {
  const params = dateQuery(range);
  const query = useDashboardQuery('overview', params, (token, signal) => dashboardApi.overview(token, params, signal));
  return <QueryContent query={query}>{(data) => {
    const kpis = [
      { label: 'Tổng doanh thu', value: formatCurrency(data.totalRevenue), note: 'Doanh thu đã thu tiền trong kỳ', icon: Wallet, tone: 'blue' },
      { label: 'Đơn hàng thành công', value: formatNumber(data.totalPaidOrders), note: 'Đơn hàng đã thu tiền trong kỳ', icon: ShoppingBag, tone: 'green' },
      { label: 'Giá trị TB / đơn', value: formatCurrency(data.averageOrderValue), note: 'Giá trị trung bình mỗi đơn', icon: Banknote, tone: 'violet' },
      { label: 'Khách hàng mới', value: formatNumber(data.newCustomersCount), note: 'Khách hàng đăng ký trong kỳ', icon: UserPlus, tone: 'cyan' },
    ];
    const actions = [
      { label: 'Đơn chờ xử lý', value: data.pendingProcessingOrders, to: '/admin/orders', icon: ClipboardList, tone: 'blue' },
      { label: 'Đang giao hàng', value: data.shippingOrders, to: '/admin/shipments', icon: Truck, tone: 'cyan' },
      { label: 'Biến thể sắp hết hàng', value: data.lowStockVariantsCount, to: '/admin/inventory', icon: Warehouse, tone: 'amber' },
      { label: 'Trả hàng chờ duyệt', value: data.pendingReturnsCount, to: '/admin/returns', icon: RotateCcw, tone: 'rose' },
      { label: 'Phiếu nhập nháp', value: data.draftGoodsReceiptsCount, to: '/admin/goods-receipts', icon: PackagePlus, tone: 'violet' },
    ];
    return <>
      <section className="dash-kpis" aria-label="Chỉ số tổng quan trong kỳ">
        {kpis.map(({ label, value, note, icon: Icon, tone }) => <article className={`dash-kpi dash-tone-${tone}`} key={label}>
          <div className="dash-kpi-top"><span>{label}</span><span className="dash-kpi-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span></div>
          <strong className="dash-kpi-value">{value}</strong><p>{note}</p>
        </article>)}
      </section>
      <section className="dash-actions-section" aria-labelledby="dash-actions-title">
        <div className="dash-section-label"><h2 id="dash-actions-title">Cần bạn chú ý</h2><span>Tình trạng hiện tại · không phụ thuộc khoảng ngày</span></div>
        <div className="dash-actions">{actions.map(({ label, value, to, icon: Icon, tone }) => <Link key={label} to={to} className={`dash-action dash-tone-${tone}`}>
          <span className="dash-action-icon"><Icon size={18} aria-hidden="true" /></span><div><strong>{formatNumber(value)}</strong><span>{label}</span></div><ArrowUpRight size={16} className="dash-action-arrow" aria-hidden="true" />
        </Link>)}</div>
      </section>
    </>;
  }}</QueryContent>;
}
