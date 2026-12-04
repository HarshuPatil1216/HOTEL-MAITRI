import { useCallback, useEffect, useState } from 'react';
import { Volume2, VolumeX, ChefHat, LogOut, Clock, Wifi, CheckCircle2, Flame, BellRing } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { subscribeTopic } from '../lib/websocket';
import { formatTimeAgo, playKitchenChime, speakAnnouncement } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Order, OrderStatus } from '../types';

export function ChefDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'NEW' | 'PREPARING' | 'READY'>('ALL');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [, setTick] = useState(0);

  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get<Order[]>('/api/chef/orders');
      setOrders(res.data);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to fetch kitchen orders'), 'error');
    }
  }, [showToast]);

  useEffect(() => {
    void fetchOrders();
    const timer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  useEffect(() => {
    return subscribeTopic(
      '/topic/kds',
      (event) => {
        void fetchOrders();
        if (event.eventType === 'ORDER_CREATED') {
          showToast(
            `New Order #${event.order?.orderNumber} from Table #${event.tableNumber}`,
            'info'
          );
          if (audioEnabled) {
            playKitchenChime();
            if (event.announcementText) {
              setTimeout(() => speakAnnouncement(event.announcementText!, 'mr-IN'), 450);
            }
          }
        }
      },
      setWsConnected
    );
  }, [fetchOrders, audioEnabled, showToast]);

  const updateOrderStatus = async (orderId: number, status: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/api/chef/orders/${orderId}/status`, { status });
      await fetchOrders();
      showToast(`Order marked ${status}`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update status'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const visibleOrders = orders.filter((o) => {
    if (filter === 'ALL') return true;
    if (filter === 'NEW') return o.status === 'NEW' || o.status === 'ACCEPTED';
    return o.status === filter;
  });

  const newCount = orders.filter((o) => o.status === 'NEW' || o.status === 'ACCEPTED').length;
  const prepCount = orders.filter((o) => o.status === 'PREPARING').length;
  const readyCount = orders.filter((o) => o.status === 'READY').length;

  return (
    <div className="min-h-screen bg-kdsbg text-stone-100 flex flex-col">
      {/* Top KDS Bar */}
      <header className="border-b border-stone-800 bg-kdscard px-4 sm:px-6 py-3.5 sticky top-0 z-20">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-saffron text-white flex items-center justify-center">
              <ChefHat className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Kitchen Display System</h1>
              <p className="text-xs text-stone-400">
                Chef: {user?.fullName} • Real-Time Live Queue
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                wsConnected
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                  : 'bg-red-950/80 text-red-300 border-red-800'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              {wsConnected ? 'Live WebSocket' : 'Reconnecting...'}
            </span>

            <button
              onClick={() => {
                const next = !audioEnabled;
                setAudioEnabled(next);
                if (next) {
                  playKitchenChime();
                  speakAnnouncement('स्वयंपाकघर मराठी आवाज सूचना सुरू झाल्या आहेत.', 'mr-IN');
                }
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                audioEnabled
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-stone-800 text-stone-400 border-stone-700'
              }`}
            >
              {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {audioEnabled ? 'मराठी TTS On' : 'Audio Muted'}
            </button>

            <button
              onClick={() => {
                playKitchenChime();
                speakAnnouncement('टेबल नंबर ५ साठी नवीन ऑर्डर आली आहे. दोन पनीर मसाला आणि एक रोटी तयार करा.', 'mr-IN');
              }}
              className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-semibold border border-stone-700"
            >
              Test मराठी Voice
            </button>

            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Filter Strip */}
      <div className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-5 flex flex-wrap gap-2.5">
        {[
          { key: 'ALL' as const, label: `All Active (${orders.length})` },
          { key: 'NEW' as const, label: `New / Accepted (${newCount})` },
          { key: 'PREPARING' as const, label: `Preparing (${prepCount})` },
          { key: 'READY' as const, label: `Ready for Pickup (${readyCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
              filter === tab.key
                ? 'bg-saffron text-white shadow'
                : 'bg-kdscard text-stone-300 border border-stone-800 hover:border-stone-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Order Tickets Grid */}
      <main className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 flex-1">
        {visibleOrders.length === 0 ? (
          <div className="bg-kdscard border border-stone-800 rounded-2xl p-14 text-center space-y-2">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h2 className="text-xl font-bold">Kitchen Queue Clear</h2>
            <p className="text-sm text-stone-400">
              Incoming QR and Waiter orders will appear here instantly with audio alert.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {visibleOrders.map((order) => {
              const stripeColor =
                order.status === 'NEW'
                  ? 'border-t-amber-400'
                  : order.status === 'ACCEPTED'
                    ? 'border-t-sky-400'
                    : order.status === 'PREPARING'
                      ? 'border-t-saffron'
                      : 'border-t-emerald-400';

              return (
                <div
                  key={order.id}
                  className={`bg-kdscard border border-stone-800 border-t-4 ${stripeColor} rounded-2xl p-4 flex flex-col justify-between shadow-lg`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-2xl font-extrabold tracking-tight text-white">
                          Table #{order.tableNumber}
                        </div>
                        <div className="font-mono text-xs text-stone-400 mt-0.5">
                          {order.orderNumber}
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-extrabold uppercase ${
                            order.source === 'QR'
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                          }`}
                        >
                          {order.source}
                        </span>
                        <div className="text-xs text-stone-400 flex items-center justify-end gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {formatTimeAgo(order.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div className="border-y border-stone-800 py-3 space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-start gap-2.5 text-base">
                          <span className="px-2 py-0.5 rounded-lg bg-stone-800 text-amber-300 font-mono font-bold tabular-nums shrink-0">
                            {item.quantity}×
                          </span>
                          <div className="leading-snug">
                            <div className="font-semibold text-white">
                              {item.itemNameMr ? `${item.itemNameMr} (${item.itemName})` : item.itemName}
                            </div>
                            {item.notes && (
                              <div className="text-xs text-amber-300 mt-0.5">Note: {item.notes}</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {order.specialInstructions && (
                      <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-sm text-amber-200">
                        <span className="font-bold">Special Note:</span> {order.specialInstructions}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
                      Status: <span className="text-white">{order.status}</span>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      {order.status === 'NEW' && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'ACCEPTED')}
                          className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm transition flex items-center justify-center gap-2"
                        >
                          <BellRing className="w-4 h-4" />
                          Accept Order
                        </button>
                      )}
                      {(order.status === 'NEW' || order.status === 'ACCEPTED') && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'PREPARING')}
                          className="w-full py-3 rounded-xl bg-saffron hover:bg-orange-600 text-white font-bold text-sm transition flex items-center justify-center gap-2"
                        >
                          <Flame className="w-4 h-4" />
                          Start Preparing
                        </button>
                      )}
                      {(order.status === 'PREPARING' || order.status === 'READY') && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'COMPLETED')}
                          className="w-full py-3.5 rounded-xl bg-basil hover:bg-emerald-600 text-white font-bold text-base transition flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          Mark Completed (पूर्ण)
                        </button>
                      )}
                      {(order.status === 'NEW' || order.status === 'ACCEPTED') && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => updateOrderStatus(order.id, 'COMPLETED')}
                          className="w-full py-2.5 rounded-xl bg-emerald-800/80 hover:bg-basil text-emerald-100 font-bold text-xs transition flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Complete Directly
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
