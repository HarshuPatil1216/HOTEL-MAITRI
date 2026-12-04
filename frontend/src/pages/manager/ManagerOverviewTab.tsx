import { IndianRupee, ShoppingBag, Flame, CheckCircle2, Clock, Grid3X3, TrendingUp, ArrowRight } from 'lucide-react';
import { formatCurrency, formatTimeAgo } from '../../lib/format';
import { DashboardSummary, Order, RestaurantTable } from '../../types';
import { ManagerSection } from './ManagerLayout';

export function ManagerOverviewTab({
  summary,
  tables,
  recentOrders,
  currency,
  onNavigate,
}: {
  summary: DashboardSummary | null;
  tables: RestaurantTable[];
  recentOrders: Order[];
  currency: string;
  onNavigate: (s: ManagerSection) => void;
}) {
  const cards = [
    {
      label: "Today's Revenue",
      value: formatCurrency(summary?.todayRevenue ?? 0, currency),
      icon: IndianRupee,
      tone: 'bg-orange-50 text-saffron',
    },
    {
      label: 'Total Sales (All-Time)',
      value: formatCurrency(summary?.totalSales ?? 0, currency),
      icon: TrendingUp,
      tone: 'bg-emerald-50 text-basil',
    },
    {
      label: 'Total Orders',
      value: String(summary?.totalOrders ?? 0),
      icon: ShoppingBag,
      tone: 'bg-stone-100 text-cardamom',
    },
    {
      label: 'Active Orders',
      value: String(summary?.activeOrders ?? 0),
      icon: Clock,
      tone: 'bg-amber-50 text-brass',
    },
    {
      label: 'Pending / Preparing / Ready',
      value: `${summary?.pendingOrders ?? 0} / ${summary?.preparingOrders ?? 0} / ${summary?.readyOrders ?? 0}`,
      icon: Flame,
      tone: 'bg-orange-50 text-saffron',
    },
    {
      label: 'Tables (Available / Occupied)',
      value: `${summary?.availableTables ?? 0} / ${summary?.occupiedTables ?? 0} of ${summary?.totalTables ?? 0}`,
      icon: Grid3X3,
      tone: 'bg-emerald-50 text-basil',
    },
    {
      label: 'Average Order Value',
      value: formatCurrency(summary?.averageOrderValue ?? 0, currency),
      icon: CheckCircle2,
      tone: 'bg-stone-100 text-cardamom',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-stone-500">{c.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${c.tone}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="font-mono text-xl font-bold text-cardamom tabular-nums">{c.value}</div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Live Table Status Grid */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold">Live Floor Tables</h2>
            <button
              onClick={() => onNavigate('tables')}
              className="text-xs font-semibold text-saffron inline-flex items-center gap-1 hover:underline"
            >
              Manage Tables <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {tables.filter((t) => t.active).map((t) => {
              const occupied = t.status === 'OCCUPIED';
              return (
                <button
                  key={t.id}
                  onClick={() => onNavigate(occupied ? 'billing' : 'tables')}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    occupied ? 'bg-red-50/50 border-red-200' : 'bg-emerald-50/50 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">Table #{t.tableNumber}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        occupied ? 'bg-chili text-white' : 'bg-basil text-white'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-stone-600">
                    <span>{occupied ? `${t.activeOrderCount} order(s)` : `Seats ${t.capacity}`}</span>
                    <span className="font-mono font-bold tabular-nums text-cardamom">
                      {formatCurrency(t.currentBillAmount, currency)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Orders Table */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold">Recent Orders</h2>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-saffron inline-flex items-center gap-1 hover:underline"
            >
              All Orders <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-left text-xs text-stone-500">
                  <th className="pb-2 font-semibold">Order</th>
                  <th className="pb-2 font-semibold">Table</th>
                  <th className="pb-2 font-semibold">Source</th>
                  <th className="pb-2 font-semibold">Status</th>
                  <th className="pb-2 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {recentOrders.slice(0, 8).map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5">
                      <div className="font-mono text-xs font-bold">{o.orderNumber}</div>
                      <div className="text-[11px] text-stone-400">{formatTimeAgo(o.createdAt)}</div>
                    </td>
                    <td className="py-2.5 font-medium">Table #{o.tableNumber}</td>
                    <td className="py-2.5">
                      <span className="text-xs px-2 py-0.5 rounded bg-stone-100 font-semibold">
                        {o.source}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          o.status === 'READY' || o.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : o.status === 'PREPARING'
                              ? 'bg-orange-100 text-orange-800'
                              : o.status === 'SERVED'
                                ? 'bg-stone-100 text-stone-700'
                                : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
                      {formatCurrency(o.subtotalAmount, currency)}
                    </td>
                  </tr>
                ))}
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-stone-400 text-xs">
                      No orders recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
