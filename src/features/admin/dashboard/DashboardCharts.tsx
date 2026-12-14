import { useId, useState } from 'react';
import { ChartColumnIncreasing, ChartNoAxesCombined, ChartPie, FolderTree, Tags } from 'lucide-react';
import type { RevenueGroupBy, RevenuePointResponse } from '../../../shared/api/dto/dashboard.dto';
import { dashboardApi } from '../../../shared/api/endpoints/dashboardApi';
import { dateQuery, formatCompact, formatCurrency, formatNumber, formatPercent, periodLabel, statusInfo, type DateRange } from './dashboardUtils';
import { useDashboardQuery } from './useDashboardQuery';
import { EmptyChart, Panel, QueryContent, WidgetDateFilter } from './DashboardUI';

function RevenueChart({ data }: { data: RevenuePointResponse[] }) {
  const gradientId = useId();
  const tooltipId = useId();
  const [activePeriod, setActivePeriod] = useState<string | null>(null);
  const points = [...data].sort((a, b) => a.period.localeCompare(b.period));
  const active = points.find((point) => point.period === activePeriod);
  if (!points.length) return <EmptyChart message="Chưa có doanh thu được ghi nhận trong kỳ đã chọn." />;
  const width = Math.max(720, points.length * 14);
  const left = 64;
  const right = width - 24;
  const top = 28;
  const bottom = 228;
  const maximum = Math.max(...points.map((point) => point.revenue), 1);
  const step = 10 ** Math.floor(Math.log10(maximum));
  const ceiling = Math.ceil(maximum / step) * step;
  const x = (index: number) => points.length === 1 ? (left + right) / 2 : left + index / (points.length - 1) * (right - left);
  const y = (value: number) => bottom - value / ceiling * (bottom - top);
  const line = points.map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point.revenue)}`).join(' ');
  const area = `${line} L${x(points.length - 1)},${bottom} L${x(0)},${bottom} Z`;
  const activeIndex = active ? points.indexOf(active) : -1;
  const total = points.reduce((sum, point) => sum + point.revenue, 0);
  return <>
    <div className="dash-revenue-summary"><div><span>Doanh thu trong kỳ</span><strong>{formatCurrency(total)}</strong></div><span className="dash-chart-legend"><i />Doanh thu</span></div>
    <div className="dash-revenue-plot">
      {active && <div id={tooltipId} role="tooltip" className="dash-chart-tooltip"><strong>Kỳ {active.period}</strong><dl><div><dt>Doanh thu</dt><dd>{formatCurrency(active.revenue)}</dd></div><div><dt>Số đơn</dt><dd>{formatNumber(active.orderCount)}</dd></div><div><dt>Số SP bán</dt><dd>{formatNumber(active.itemsSold)}</dd></div></dl></div>}
      <div className="dash-chart-scroll" role="region" aria-label="Biểu đồ doanh thu; cuộn ngang để xem thêm kỳ" tabIndex={0}>
        <svg viewBox={`0 0 ${width} 264`} style={{ minWidth: width > 840 ? width : undefined }} className="dash-revenue-svg" role="group" aria-label="Doanh thu theo thời gian. Chọn một kỳ để xem chi tiết." onPointerLeave={() => setActivePeriod(null)}>
          <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" /><stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" /></linearGradient></defs>
          {[0, 1, 2, 3, 4].map((tick) => <g key={tick} aria-hidden="true"><line x1={left} x2={right} y1={top + (bottom - top) * tick / 4} y2={top + (bottom - top) * tick / 4} stroke="#e2e8f0" strokeDasharray="4 5" /><text x={left - 12} y={top + (bottom - top) * tick / 4 + 4} textAnchor="end">{formatCompact(ceiling * (1 - tick / 4))}</text></g>)}
          <path d={area} fill={`url(#${gradientId})`} aria-hidden="true" /><path d={line} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinejoin="round" aria-hidden="true" />
          {points.length === 1 && <circle cx={x(0)} cy={y(points[0].revenue)} r="5" fill="#2563eb" aria-hidden="true" />}
          {active && <g aria-hidden="true"><line x1={x(activeIndex)} x2={x(activeIndex)} y1={top} y2={bottom} stroke="#93c5fd" strokeDasharray="4 4" /><circle cx={x(activeIndex)} cy={y(active.revenue)} r="5" fill="#2563eb" stroke="white" strokeWidth="3" /></g>}
          {points.map((point, index) => {
            const start = index === 0 ? left : (x(index - 1) + x(index)) / 2;
            const end = index === points.length - 1 ? right : (x(index) + x(index + 1)) / 2;
            return <g key={point.period}>
              {(index % Math.max(1, Math.ceil(points.length / 7)) === 0 || index === points.length - 1) && <text x={x(index)} y={252} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'} aria-hidden="true">{periodLabel(point.period)}</text>}
              <rect x={start} y={top - 10} width={Math.max(1, end - start)} height={bottom - top + 15} fill="transparent" tabIndex={0} role="button" className="dash-chart-hit" aria-label={`${point.period}: ${formatCurrency(point.revenue)}, ${formatNumber(point.orderCount)} đơn, ${formatNumber(point.itemsSold)} sản phẩm`} aria-describedby={activePeriod === point.period ? tooltipId : undefined}
                onPointerEnter={() => setActivePeriod(point.period)} onFocus={() => setActivePeriod(point.period)} onBlur={() => setActivePeriod(null)} onClick={() => setActivePeriod(point.period)} onKeyDown={(event) => { if (event.key === 'Escape') setActivePeriod(null); if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActivePeriod(point.period); } }} />
            </g>;
          })}
        </svg>
      </div>
    </div>
    <div className="dash-chart-footer"><span>{formatNumber(points.reduce((sum, point) => sum + point.orderCount, 0))} đơn hàng</span><span>{formatNumber(points.reduce((sum, point) => sum + point.itemsSold, 0))} sản phẩm đã bán</span><span>Đơn vị: VNĐ</span></div>
    <details className="dash-data-details"><summary>Xem bảng dữ liệu doanh thu</summary><div className="dash-table-scroll" tabIndex={0} role="region" aria-label="Bảng dữ liệu doanh thu"><table className="dash-table"><caption className="dash-sr-only">Số liệu doanh thu theo kỳ</caption><thead><tr><th scope="col">Kỳ</th><th scope="col">Doanh thu</th><th scope="col">Số đơn</th><th scope="col">Số SP bán</th></tr></thead><tbody>{points.map((point) => <tr key={point.period}><th scope="row">{point.period}</th><td>{formatCurrency(point.revenue)}</td><td>{formatNumber(point.orderCount)}</td><td>{formatNumber(point.itemsSold)}</td></tr>)}</tbody></table></div></details>
  </>;
}

export function RevenueWidget({ globalRange }: { globalRange: DateRange }) {
  const [range, setRange] = useState(globalRange);
  const [groupBy, setGroupBy] = useState<RevenueGroupBy>('day');
  const params = { ...dateQuery(range), groupBy };
  const query = useDashboardQuery('revenue', params, (token, signal) => dashboardApi.revenue(token, params, signal));
  return <Panel title="Xu hướng doanh thu" description="Theo dõi hiệu quả kinh doanh theo thời gian" icon={<ChartNoAxesCombined size={19} />} controls={<div className="dash-segmented" role="group" aria-label="Nhóm doanh thu theo thời gian">{([['day', 'Ngày'], ['month', 'Tháng'], ['year', 'Năm']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={groupBy === value} onClick={() => setGroupBy(value)}>{label}</button>)}</div>}>
    <WidgetDateFilter label="doanh thu" value={range} globalRange={globalRange} onChange={setRange} />
    <QueryContent query={query}>{(data) => <RevenueChart key={`${range.from}:${range.to}:${groupBy}`} data={data} />}</QueryContent>
  </Panel>;
}

export function OrderStatusWidget({ globalRange }: { globalRange: DateRange }) {
  const [range, setRange] = useState(globalRange);
  const params = dateQuery(range);
  const query = useDashboardQuery('order-status', params, (token, signal) => dashboardApi.orderStatus(token, params, signal));
  return <Panel title="Trạng thái đơn hàng" description="Phân bổ đơn hàng trong kỳ" icon={<ChartPie size={19} />}>
    <WidgetDateFilter label="trạng thái đơn hàng" value={range} globalRange={globalRange} onChange={setRange} />
    <QueryContent query={query}>{(data) => {
      const total = data.reduce((sum, row) => sum + row.orderCount, 0);
      if (!data.length || total === 0) return <EmptyChart message="Chưa có đơn hàng trong khoảng thời gian này." />;
      let offset = 0;
      return <>
        <div className="dash-donut"><svg viewBox="0 0 200 200" role="img" aria-label={`Phân bổ ${formatNumber(total)} đơn hàng; chi tiết trong chú thích bên dưới`}><circle cx="100" cy="100" r="76" fill="none" stroke="#f1f5f9" strokeWidth="23" />{data.map((row) => {
          const share = row.orderCount / total * 100;
          const start = offset;
          offset += share;
          return <circle key={row.status} cx="100" cy="100" r="76" fill="none" stroke={statusInfo(row.status).color} strokeWidth="23" pathLength={100} strokeDasharray={`${share} ${100 - share}`} strokeDashoffset={-start} transform="rotate(-90 100 100)"><title>{statusInfo(row.status).label}: {formatNumber(row.orderCount)} đơn · {formatPercent(row.percentage)} · {formatCurrency(row.totalAmount)}</title></circle>;
        })}</svg><div className="dash-donut-center"><strong>{formatNumber(total)}</strong><span>Tổng đơn hàng</span></div></div>
        <ul className="dash-status-legend">{data.map((row) => <li key={row.status}><span className="dash-status-dot" style={{ backgroundColor: statusInfo(row.status).color }} /><div><strong>{statusInfo(row.status).label}</strong><span>{formatNumber(row.orderCount)} đơn · {formatCurrency(row.totalAmount)}</span></div><b>{formatPercent(row.percentage)}</b></li>)}</ul>
      </>;
    }}</QueryContent>
  </Panel>;
}

export function BreakdownWidget({ globalRange, type }: { globalRange: DateRange; type: 'category' | 'brand' }) {
  const [range, setRange] = useState(globalRange);
  const params = dateQuery(range);
  const category = type === 'category';
  const query = useDashboardQuery(`${type}-revenue`, params, (token, signal) => category ? dashboardApi.categoryRevenue(token, params, signal) : dashboardApi.brandRevenue(token, params, signal));
  return <Panel title={`Doanh thu theo ${category ? 'danh mục' : 'thương hiệu'}`} description="Tỷ trọng doanh thu và số lượng đã bán" icon={category ? <FolderTree size={19} /> : <Tags size={19} />}>
    <WidgetDateFilter label={category ? 'danh mục' : 'thương hiệu'} value={range} globalRange={globalRange} onChange={setRange} />
    <QueryContent query={query}>{(data) => !data.length ? <EmptyChart /> : <div className={`dash-breakdown ${category ? '' : 'dash-breakdown-brands'}`}>
      <div className="dash-breakdown-total"><ChartColumnIncreasing size={17} aria-hidden="true" /><span>Tổng doanh thu</span><strong>{formatCurrency(data.reduce((sum, row) => sum + row.revenue, 0))}</strong></div>
      <ul>{[...data].sort((a, b) => b.revenue - a.revenue).map((row) => <li key={row.id}>
        <div className="dash-breakdown-row"><strong>{row.name}</strong><span>{formatCurrency(row.revenue)} <b>{formatPercent(row.percentage)}</b></span></div>
        <div className="dash-bar-track" role="img" aria-label={`${row.name}: ${formatPercent(row.percentage)} doanh thu`}><span style={{ width: `${Math.max(0, Math.min(100, row.percentage))}%` }} /></div>
        <p>{formatNumber(row.quantitySold)} sản phẩm đã bán</p>
      </li>)}</ul>
    </div>}</QueryContent>
  </Panel>;
}
