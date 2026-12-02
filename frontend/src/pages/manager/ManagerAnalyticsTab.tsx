import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';
import { Download, FileSpreadsheet, TrendingUp, TrendingDown } from 'lucide-react';
import { api, API_BASE_URL, getApiErrorMessage } from '../../lib/api';
import { formatCurrency } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { FullAnalyticsResponse } from '../../types';

const PRESETS = [
  { key: 'TODAY', label: 'Today' },
  { key: 'YESTERDAY', label: 'Yesterday' },
  { key: 'LAST_7_DAYS', label: 'Last 7 Days' },
  { key: 'LAST_30_DAYS', label: 'Last 30 Days' },
  { key: 'THIS_MONTH', label: 'This Month' },
  { key: 'LAST_MONTH', label: 'Last Month' },
  { key: 'CUSTOM', label: 'Custom Range' },
];

const REPORT_TYPES = [
  { key: 'DAILY_SALES', label: 'Daily Sales Report' },
  { key: 'WEEKLY_SALES', label: 'Weekly Sales Report' },
  { key: 'MONTHLY_SALES', label: 'Monthly Sales Report' },
  { key: 'ORDERS', label: 'Order Report' },
  { key: 'FOOD_ITEMS', label: 'Food Item Sales Report' },
  { key: 'PAYMENTS', label: 'Payment Report' },
  { key: 'GST', label: 'GST Report' },
  { key: 'TABLES', label: 'Table-Wise Report' },
];

const COLORS = ['#D96B27', '#1E7F5C', '#1E1B18', '#B8862D', '#C83E37'];

export function ManagerAnalyticsTab({ currency }: { currency: string }) {
  const [range, setRange] = useState('LAST_7_DAYS');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<FullAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState('DAILY_SALES');
  const { showToast } = useToast();

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { range };
      if (range === 'CUSTOM' && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const res = await api.get<FullAnalyticsResponse>('/api/manager/analytics/full', { params });
      setData(res.data);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load analytics'), 'error');
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate, showToast]);

  useEffect(() => {
    if (range !== 'CUSTOM' || (startDate && endDate)) {
      void loadAnalytics();
    }
  }, [range, startDate, endDate, loadAnalytics]);

  const exportReport = async (format: 'PDF' | 'EXCEL') => {
    try {
      const params: Record<string, string> = { reportType, format, range };
      if (range === 'CUSTOM' && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const res = await api.get(`${API_BASE_URL}/api/manager/reports/export`, {
        params,
        responseType: 'blob',
      });
      const ext = format === 'EXCEL' ? 'xlsx' : 'pdf';
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hotel-maitri-${reportType.toLowerCase()}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`${format} report downloaded`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to export report'), 'error');
    }
  };

  const f = data?.financial;
  const sourcePie = f
    ? [
        { name: 'QR Orders', value: f.qrOrders },
        { name: 'Waiter Orders', value: f.waiterOrders },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => setRange(p.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                range === p.key ? 'bg-cardamom text-sand' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {range === 'CUSTOM' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-stone-200 text-xs"
            />
            <span className="text-xs text-stone-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-stone-200 text-xs"
            />
          </div>
        )}
      </div>

      {/* Reports Export Strip */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-stone-600 uppercase tracking-wider">Export Reports</span>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
          >
            {REPORT_TYPES.map((r) => (
              <option key={r.key} value={r.key}>{r.label}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportReport('PDF')}
            className="px-4 py-2 rounded-xl bg-cardamom text-sand text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-stone-800"
          >
            <Download className="w-4 h-4" /> Export PDF
          </button>
          <button
            onClick={() => exportReport('EXCEL')}
            className="px-4 py-2 rounded-xl bg-basil text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-700"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Excel (.xlsx)
          </button>
        </div>
      </div>

      {loading || !data || !f ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-stone-400 text-sm">
          Loading live PostgreSQL analytics...
        </div>
      ) : (
        <>
          {/* Financial Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="text-xs text-stone-500 font-semibold">Period Revenue</div>
              <div className="font-mono text-xl font-bold mt-1 tabular-nums">
                {formatCurrency(f.totalRevenue, currency)}
              </div>
              <div
                className={`text-xs font-semibold mt-1 inline-flex items-center gap-1 ${
                  f.revenueGrowthPercent >= 0 ? 'text-basil' : 'text-chili'
                }`}
              >
                {f.revenueGrowthPercent >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {f.revenueGrowthPercent}% vs prev
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="text-xs text-stone-500 font-semibold">GST Collected</div>
              <div className="font-mono text-xl font-bold mt-1 tabular-nums">
                {formatCurrency(f.gstCollected, currency)}
              </div>
              <div className="text-xs text-stone-400 mt-1">
                Discounts: {formatCurrency(f.totalDiscounts, currency)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="text-xs text-stone-500 font-semibold">Cash / UPI / Card</div>
              <div className="font-mono text-sm font-bold mt-1 tabular-nums space-y-0.5">
                <div>Cash: {formatCurrency(f.cashPayments, currency)}</div>
                <div>UPI: {formatCurrency(f.upiPayments, currency)}</div>
                <div>Card/Other: {formatCurrency(f.cardPayments + f.otherPayments, currency)}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="text-xs text-stone-500 font-semibold">Pending Payments</div>
              <div className="font-mono text-xl font-bold text-chili mt-1 tabular-nums">
                {formatCurrency(f.pendingPayments, currency)}
              </div>
              <div className="text-xs text-stone-400 mt-1">
                AOV: {formatCurrency(f.averageOrderValue, currency)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="text-xs text-stone-500 font-semibold">Orders Breakdown</div>
              <div className="font-mono text-xl font-bold mt-1 tabular-nums">{f.totalOrders}</div>
              <div className="text-xs text-stone-500 mt-1">
                Completed: {f.completedOrders} • Active: {f.pendingOrders}
              </div>
            </div>
          </div>

          {/* Charts Grid Row 1 */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <h3 className="font-serif text-lg font-bold mb-4">Revenue Trend ({data.startDate} to {data.endDate})</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.revenueTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="revenue" stroke="#D96B27" strokeWidth={3} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <h3 className="font-serif text-lg font-bold mb-4">QR vs Waiter Orders</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={sourcePie} dataKey="value" nameKey="name" outerRadius={80} label>
                      {sourcePie.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 text-xs font-semibold">
                <span className="text-saffron">QR: {f.qrOrders}</span>
                <span className="text-basil">Waiter: {f.waiterOrders}</span>
              </div>
            </div>
          </div>

          {/* Charts Grid Row 2: Top Selling & Category Sales */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <h3 className="font-serif text-lg font-bold mb-4">Top 5 Best-Selling Dishes</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topSellingItems} layout="vertical" margin={{ left: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#D96B27" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <h3 className="font-serif text-lg font-bold mb-4">Category-Wise Sales ({currency})</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.categorySales} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="amount" fill="#1E7F5C" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Peak Hours & Table Analytics */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <h3 className="font-serif text-lg font-bold mb-4">Peak Hours Distribution</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.peakHours.filter((h) => h.orders > 0 || (h.hour >= 10 && h.hour <= 23))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="orders" fill="#1E1B18" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm overflow-x-auto">
              <h3 className="font-serif text-lg font-bold mb-3">Table Utilization &amp; Revenue</h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-left text-stone-500">
                    <th className="pb-2">Table</th>
                    <th className="pb-2 text-right">Sessions</th>
                    <th className="pb-2 text-right">Avg Stay</th>
                    <th className="pb-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.tableAnalytics.map((t) => (
                    <tr key={t.tableNumber}>
                      <td className="py-2 font-semibold">Table #{t.tableNumber}</td>
                      <td className="py-2 text-right tabular-nums">{t.sessionCount}</td>
                      <td className="py-2 text-right tabular-nums">{t.avgOccupancyMinutes}m</td>
                      <td className="py-2 text-right font-mono font-bold tabular-nums">
                        {formatCurrency(t.revenue, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
