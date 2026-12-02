import { useState } from 'react';
import { Clock, CheckCircle2, XCircle, ChefHat } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatCurrency, formatDateTime, formatTimeAgo } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Order, OrderStatus } from '../../types';

export function ManagerOrdersTab({
  orders,
  currency,
  onRefresh,
}: {
  orders: Order[];
  currency: string;
  onRefresh: () => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const { showToast } = useToast();

  const filtered = orders.filter((o) => (statusFilter === 'ALL' ? true : o.status === statusFilter));

  const changeStatus = async (orderId: number, status: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/api/manager/orders/${orderId}/status`, { status });
      showToast(`Order updated to ${status}`, 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update order'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'NEW', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED', 'CANCELLED'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
              statusFilter === s
                ? 'bg-cardamom text-sand border-cardamom'
                : 'bg-white text-stone-600 border-stone-200'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((o) => (
          <div key={o.id} className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-bold text-base">Table #{o.tableNumber}</div>
                <div className="font-mono text-xs text-stone-500">{o.orderNumber}</div>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-stone-100">
                  {o.status}
                </span>
                <div className="text-[11px] text-stone-400 mt-1 flex items-center justify-end gap-1">
                  <Clock className="w-3 h-3" /> {formatTimeAgo(o.createdAt)}
                </div>
              </div>
            </div>

            <div className="text-xs text-stone-500">
              Source: <strong>{o.source}</strong>
              {o.waiterName ? ` (${o.waiterName})` : ''} • {formatDateTime(o.createdAt)}
            </div>

            <div className="divide-y divide-stone-100 text-sm">
              {o.items.map((it) => (
                <div key={it.id} className="py-1.5 flex justify-between">
                  <span>
                    <strong>{it.quantity}×</strong> {it.itemName}
                  </span>
                  <span className="font-mono tabular-nums">{formatCurrency(it.lineTotal, currency)}</span>
                </div>
              ))}
            </div>

            {o.specialInstructions && (
              <div className="text-xs bg-amber-50 text-amber-900 rounded-lg px-3 py-1.5">
                Note: {o.specialInstructions}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-stone-100">
              <span className="font-mono font-bold tabular-nums">
                {formatCurrency(o.subtotalAmount, currency)}
              </span>

              <div className="flex gap-1.5">
                {o.status === 'NEW' && (
                  <button
                    disabled={updatingId === o.id}
                    onClick={() => changeStatus(o.id, 'PREPARING')}
                    className="px-2.5 py-1.5 rounded-lg bg-saffron text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <ChefHat className="w-3.5 h-3.5" /> Prepare
                  </button>
                )}
                {o.status === 'PREPARING' && (
                  <button
                    disabled={updatingId === o.id}
                    onClick={() => changeStatus(o.id, 'READY')}
                    className="px-2.5 py-1.5 rounded-lg bg-basil text-white text-xs font-semibold"
                  >
                    Mark Ready
                  </button>
                )}
                {o.status === 'READY' && (
                  <button
                    disabled={updatingId === o.id}
                    onClick={() => changeStatus(o.id, 'SERVED')}
                    className="px-2.5 py-1.5 rounded-lg bg-cardamom text-sand text-xs font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Served
                  </button>
                )}
                {(o.status === 'NEW' || o.status === 'ACCEPTED' || o.status === 'PREPARING') && (
                  <button
                    disabled={updatingId === o.id}
                    onClick={() => changeStatus(o.id, 'CANCELLED')}
                    className="px-2.5 py-1.5 rounded-lg border border-red-200 text-chili text-xs font-semibold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400 text-sm">
            No orders match this status.
          </div>
        )}
      </div>
    </div>
  );
}
