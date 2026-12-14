import { useState } from 'react';
import { Archive, ArrowUpRight, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../../../shared/api/endpoints/dashboardApi';
import { dateQuery, formatCurrency, formatNumber, type DateRange } from './dashboardUtils';
import { EmptyChart, Panel, QueryContent, WidgetDateFilter } from './DashboardUI';
import { useDashboardQuery } from './useDashboardQuery';

export function ProductRankingWidget({ globalRange, type }: { globalRange: DateRange; type: 'top' | 'least' }) {
  const [range, setRange] = useState(globalRange);
  const [limit, setLimit] = useState(10);
  const top = type === 'top';
  const params = { ...dateQuery(range), limit };
  const query = useDashboardQuery(`${type}-selling`, params, (token, signal) => top ? dashboardApi.topSelling(token, params, signal) : dashboardApi.leastSelling(token, params, signal));
  const title = top ? 'Biến thể bán chạy nhất' : 'Biến thể bán chậm / tồn đọng';
  return <Panel title={title} description={top ? 'Những sản phẩm đóng góp nhiều lượt bán' : 'Theo dõi hàng bán ít để có kế hoạch phù hợp'} icon={top ? <Trophy size={19} /> : <Archive size={19} />} controls={<label className="dash-limit">Hiển thị<select aria-label={`Số dòng ${title.toLowerCase()}`} value={limit} onChange={(event) => setLimit(Number(event.target.value))}>{[1, 5, 10, 20, 50].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>}>
    <WidgetDateFilter label={title.toLowerCase()} value={range} globalRange={globalRange} onChange={setRange} />
    <QueryContent query={query}>{(data) => !data.length ? <EmptyChart message="Chưa có biến thể phù hợp với khoảng thời gian đã chọn." /> : <>
      <div className="dash-table-scroll" tabIndex={0} role="region" aria-label={title}><table className="dash-table dash-product-table"><caption className="dash-sr-only">{title}</caption>
        <thead><tr><th scope="col">#</th><th scope="col">Sản phẩm / biến thể</th><th scope="col">SKU</th><th scope="col">Giá bán</th><th scope="col">Đã bán</th><th scope="col">Doanh thu</th><th scope="col">Tồn khả dụng</th></tr></thead>
        <tbody>{data.map((row, index) => {
          // The contract has no excess-stock threshold. Explain this comparison in the UI.
          const stockWarning = !top && row.availableStock > row.quantitySold;
          return <tr key={row.variantId}><td><span className={`dash-rank ${top && index < 3 ? 'dash-rank-top' : ''}`}>{String(index + 1).padStart(2, '0')}</span></td><th scope="row"><strong>{row.productName}</strong><span className="dash-variant-name">{row.variantName}</span></th><td className="dash-sku">{row.sku}</td><td>{formatCurrency(row.sellingPrice)}</td><td><strong>{formatNumber(row.quantitySold)}</strong></td><td>{formatCurrency(row.revenue)}</td><td><span className={`dash-stock ${top && row.availableStock === 0 ? 'dash-stock-empty' : stockWarning ? 'dash-stock-warning' : ''}`}>{formatNumber(row.availableStock)}{top && row.availableStock === 0 ? ' · Hết hàng' : stockWarning ? ' · Tồn > bán' : ''}</span></td></tr>;
        })}</tbody>
      </table></div>
      <div className="dash-table-footer"><span>{formatNumber(data.length)} biến thể{!top && ' · Cảnh báo khi tồn khả dụng > số đã bán trong kỳ.'}</span><Link to={top ? '/admin/products' : '/admin/inventory'}>{top ? 'Quản lý sản phẩm' : 'Quản lý tồn kho'}<ArrowUpRight size={14} aria-hidden="true" /></Link></div>
    </>}</QueryContent>
  </Panel>;
}
