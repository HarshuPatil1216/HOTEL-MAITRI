import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  TabletSmartphone, LogOut, Plus, Minus, Search, Bell, CheckCircle2,
  Wifi, ShoppingBag, Send, Users, Clock
} from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { subscribeTopic } from '../lib/websocket';
import { formatCurrency, formatTimeAgo, playKitchenChime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { VegBadge } from '../components/VegBadge';
import { Category, MenuItem, Order, PortionSize, RestaurantTable } from '../types';

export function WaiterDashboardPage() {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [wsConnected, setWsConnected] = useState(false);

  const [activeTab, setActiveTab] = useState<'order' | 'tracking'>('order');
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<number | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, { item: MenuItem; portion: PortionSize; qty: number }>>({});
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const loadAll = useCallback(async () => {
    try {
      const [tRes, mRes, oRes] = await Promise.all([
        api.get<RestaurantTable[]>('/api/waiter/tables'),
        api.get<{ categories: Category[]; items: MenuItem[] }>('/api/waiter/menu'),
        api.get<Order[]>('/api/waiter/orders'),
      ]);
      setTables(tRes.data);
      setCategories(mRes.data.categories);
      setItems(mRes.data.items);
      setOrders(oRes.data);
      setSelectedTableId((prev) => prev ?? tRes.data[0]?.id ?? null);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load waiter workspace'), 'error');
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    return subscribeTopic(
      '/topic/waiter',
      (event) => {
        void loadAll();
        if ((event.eventType === 'ORDER_READY' || event.eventType === 'ORDER_COMPLETED') && event.order) {
          playKitchenChime();
          showToast(
            `Order ${event.eventType === 'ORDER_COMPLETED' ? 'Completed' : 'Ready'}! Table #${event.order.tableNumber} (${event.order.orderNumber})`,
            'success'
          );
        }
      },
      setWsConnected
    );
  }, [loadAll, showToast]);

  const readyOrders = orders.filter((o) => o.status === 'READY');
  const activeOrders = orders.filter((o) => o.status !== 'CANCELLED');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (!it.available) return false;
      if (selectedCategory !== 'ALL' && it.categoryId !== selectedCategory) return false;
      if (q && !it.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, selectedCategory, search]);

  const cartEntries = Object.values(cart);
  const getEntryUnitPrice = (item: MenuItem, portion: PortionSize) =>
    portion === 'HALF' && item.halfPrice != null ? item.halfPrice : item.price;
  const cartTotal = cartEntries.reduce((s, e) => s + getEntryUnitPrice(e.item, e.portion) * e.qty, 0);

  const adjustCart = (item: MenuItem, delta: number, portion: PortionSize = 'FULL') => {
    const key = `${item.id}_${portion}`;
    setCart((prev) => {
      const cur = prev[key]?.qty || 0;
      const next = cur + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: { item, portion, qty: next } };
    });
  };

  const placeOrder = async () => {
    if (!selectedTableId || cartEntries.length === 0) return;
    setSubmitting(true);
    try {
      const idempotencyKey = `wtr-${selectedTableId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const res = await api.post<Order>('/api/waiter/orders', {
        tableId: selectedTableId,
        idempotencyKey,
        specialInstructions: specialInstructions.trim() || null,
        items: cartEntries.map((c) => ({ menuItemId: c.item.id, quantity: c.qty, portion: c.portion })),
      });
      setCart({});
      setSpecialInstructions('');
      showToast(`Order ${res.data.orderNumber} sent to Kitchen for Table #${res.data.tableNumber}`, 'success');
      await loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to place waiter order'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const markServed = async (orderId: number) => {
    try {
      await api.patch(`/api/waiter/orders/${orderId}/serve`);
      showToast('Order marked as Served', 'success');
      await loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to mark served'), 'error');
    }
  };

  const selectedTable = tables.find((t) => t.id === selectedTableId);

  return (
    <div className="min-h-screen bg-sand flex flex-col">
      {/* Header */}
      <header className="bg-cardamom text-sand px-4 sm:px-6 py-3 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-saffron text-white flex items-center justify-center">
              <TabletSmartphone className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-lg font-bold leading-tight">Waiter Tablet POS</h1>
              <p className="text-xs text-stone-300">Staff: {user?.fullName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-stone-800 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('order')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  activeTab === 'order' ? 'bg-saffron text-white' : 'text-stone-300'
                }`}
              >
                Take Order
              </button>
              <button
                onClick={() => setActiveTab('tracking')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  activeTab === 'tracking' ? 'bg-saffron text-white' : 'text-stone-300'
                }`}
              >
                Live Orders
                {readyOrders.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-basil text-white text-[10px]">
                    {readyOrders.length} Ready
                  </span>
                )}
              </button>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-stone-800 text-xs">
              <Wifi className={`w-3.5 h-3.5 ${wsConnected ? 'text-emerald-400' : 'text-stone-400'}`} />
              {wsConnected ? 'Live' : 'Sync'}
            </span>

            <button
              onClick={logout}
              className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Ready-to-Serve Alert Banner */}
      {readyOrders.length > 0 && (
        <div className="bg-emerald-900 text-emerald-50 px-4 py-2.5 border-b border-emerald-700">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Bell className="w-4 h-4 text-emerald-300 animate-bounce" />
              <span>
                {readyOrders.length} order(s) READY from Kitchen:{' '}
                {readyOrders.map((o) => `Table #${o.tableNumber} (${o.orderNumber})`).join(', ')}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('tracking')}
              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold"
            >
              View &amp; Serve
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 flex-1">
        {activeTab === 'order' ? (
          <div className="grid lg:grid-cols-12 gap-5">
            {/* Left: Table Selector + Menu */}
            <div className="lg:col-span-8 space-y-5">
              {/* Tables Grid */}
              <section className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
                <h2 className="text-sm font-bold text-stone-700 mb-3">1. Select Table</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {tables.map((t) => {
                    const isSelected = t.id === selectedTableId;
                    const isOccupied = t.status === 'OCCUPIED';
                    return (
                      <button
                        key={t.id}
                        onClick={() => setSelectedTableId(t.id)}
                        className={`p-3 rounded-xl border text-left transition ${
                          isSelected
                            ? 'ring-2 ring-saffron border-saffron bg-orange-50/70'
                            : isOccupied
                              ? 'border-red-200 bg-red-50/40'
                              : 'border-emerald-200 bg-emerald-50/40'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm">Table #{t.tableNumber}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isOccupied ? 'bg-chili text-white' : 'bg-basil text-white'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <div className="text-xs text-stone-500 mt-1 flex items-center justify-between">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3 h-3" /> {t.capacity}
                          </span>
                          {isOccupied && (
                            <span className="font-mono font-semibold text-cardamom tabular-nums">
                              {formatCurrency(t.currentBillAmount)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Fast Menu Tap Grid */}
              <section className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-stone-700">2. Tap Items to Add</h2>
                  <div className="relative sm:w-64">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Quick search dish..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  <button
                    onClick={() => setSelectedCategory('ALL')}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      selectedCategory === 'ALL' ? 'bg-cardamom text-sand' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    All
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCategory(c.id)}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        selectedCategory === c.id ? 'bg-cardamom text-sand' : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {filteredItems.map((item) => {
                    const fullQty = cart[`${item.id}_FULL`]?.qty || 0;
                    const halfQty = cart[`${item.id}_HALF`]?.qty || 0;
                    return (
                      <div
                        key={item.id}
                        className="border border-stone-200 rounded-xl p-3 flex flex-col justify-between gap-2 hover:border-saffron/60 transition"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <VegBadge type={item.dietaryType} />
                            <span className="font-semibold text-sm leading-tight line-clamp-1">
                              {item.name}
                            </span>
                          </div>
                          <span className="text-xs font-mono font-bold text-stone-700 tabular-nums">
                            {item.halfPrice != null
                              ? `${item.halfOptionLabel || 'H'}: ${formatCurrency(item.halfPrice)} • ${item.fullOptionLabel || 'F'}: ${formatCurrency(item.price)}`
                              : formatCurrency(item.price)}
                          </span>
                        </div>
                        {item.halfPrice != null ? (
                          <div className="grid grid-cols-2 gap-1.5">
                            {halfQty === 0 ? (
                              <button
                                onClick={() => adjustCart(item, 1, 'HALF')}
                                className="py-1.5 rounded-lg bg-orange-50 hover:bg-saffron text-saffron hover:text-white font-bold text-xs transition"
                              >
                                + {item.halfOptionLabel || 'Half'}
                              </button>
                            ) : (
                              <div className="flex items-center justify-between bg-saffron text-white rounded-lg px-2 py-1">
                                <button onClick={() => adjustCart(item, -1, 'HALF')}><Minus className="w-3 h-3" /></button>
                                <span className="font-bold text-xs tabular-nums">{halfQty}</span>
                                <button onClick={() => adjustCart(item, 1, 'HALF')}><Plus className="w-3 h-3" /></button>
                              </div>
                            )}
                            {fullQty === 0 ? (
                              <button
                                onClick={() => adjustCart(item, 1, 'FULL')}
                                className="py-1.5 rounded-lg bg-orange-50 hover:bg-saffron text-saffron hover:text-white font-bold text-xs transition"
                              >
                                + {item.fullOptionLabel || 'Full'}
                              </button>
                            ) : (
                              <div className="flex items-center justify-between bg-saffron text-white rounded-lg px-2 py-1">
                                <button onClick={() => adjustCart(item, -1, 'FULL')}><Minus className="w-3 h-3" /></button>
                                <span className="font-bold text-xs tabular-nums">{fullQty}</span>
                                <button onClick={() => adjustCart(item, 1, 'FULL')}><Plus className="w-3 h-3" /></button>
                              </div>
                            )}
                          </div>
                        ) : fullQty === 0 ? (
                          <button
                            onClick={() => adjustCart(item, 1, 'FULL')}
                            className="w-full py-2 rounded-lg bg-orange-50 hover:bg-saffron text-saffron hover:text-white font-bold text-xs transition"
                          >
                            + Add
                          </button>
                        ) : (
                          <div className="flex items-center justify-between bg-saffron text-white rounded-lg px-2.5 py-1.5">
                            <button onClick={() => adjustCart(item, -1, 'FULL')}>
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="font-bold text-sm tabular-nums">{fullQty}</span>
                            <button onClick={() => adjustCart(item, 1, 'FULL')}>
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right: Current Order Ticket */}
            <div className="lg:col-span-4">
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm sticky top-20 space-y-4">
                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-saffron" />
                    <h3 className="font-bold text-base">
                      {selectedTable ? `Table #${selectedTable.tableNumber}` : 'Select a Table'}
                    </h3>
                  </div>
                  {selectedTable && (
                    <span className="text-xs text-stone-500">{selectedTable.displayName}</span>
                  )}
                </div>

                {cartEntries.length === 0 ? (
                  <p className="text-sm text-stone-400 py-8 text-center">
                    Tap dishes on the left to build a table order.
                  </p>
                ) : (
                  <div className="divide-y divide-stone-100 max-h-72 overflow-y-auto">
                    {cartEntries.map(({ item, portion, qty }) => {
                      const uPrice = getEntryUnitPrice(item, portion);
                      const pTag =
                        item.halfPrice != null
                          ? ` (${portion === 'HALF' ? item.halfOptionLabel || 'Half' : item.fullOptionLabel || 'Full'})`
                          : '';
                      return (
                        <div key={`${item.id}_${portion}`} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{item.name}{pTag}</div>
                            <div className="text-xs text-stone-500 font-mono tabular-nums">
                              {formatCurrency(uPrice * qty)}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 bg-stone-100 rounded-lg px-2 py-1">
                            <button onClick={() => adjustCart(item, -1, portion)}>
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold w-5 text-center tabular-nums">{qty}</span>
                            <button onClick={() => adjustCart(item, 1, portion)}>
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Special Instructions
                  </label>
                  <input
                    type="text"
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="e.g., Serve starters first..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                </div>

                <div className="bg-stone-50 rounded-xl p-3 flex justify-between items-center">
                  <span className="text-xs font-semibold text-stone-600">Order Subtotal</span>
                  <span className="font-mono font-bold text-base tabular-nums">
                    {formatCurrency(cartTotal)}
                  </span>
                </div>

                <button
                  disabled={!selectedTableId || cartEntries.length === 0 || submitting}
                  onClick={placeOrder}
                  className="w-full py-3.5 rounded-xl bg-saffron hover:bg-orange-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Place Order to Kitchen'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeOrders.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-500 text-sm">
                No active session orders right now.
              </div>
            ) : (
              activeOrders.map((order) => (
                <div
                  key={order.id}
                  className={`bg-white rounded-2xl border p-4 shadow-sm space-y-3 ${
                    order.status === 'READY' ? 'border-basil ring-1 ring-basil/30' : 'border-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-base">Table #{order.tableNumber}</span>
                      <span className="font-mono text-xs text-stone-500 ml-2">{order.orderNumber}</span>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        order.status === 'READY'
                          ? 'bg-emerald-100 text-emerald-800'
                          : order.status === 'PREPARING'
                            ? 'bg-orange-100 text-orange-800'
                            : order.status === 'SERVED'
                              ? 'bg-stone-100 text-stone-600'
                              : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="text-xs text-stone-500 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    {formatTimeAgo(order.createdAt)} • Source: {order.source}
                  </div>

                  <div className="divide-y divide-stone-100 text-sm">
                    {order.items.map((it) => (
                      <div key={it.id} className="py-1 flex justify-between">
                        <span>
                          <strong>{it.quantity}×</strong> {it.itemName}
                        </span>
                        <span className="font-mono tabular-nums">{formatCurrency(it.lineTotal)}</span>
                      </div>
                    ))}
                  </div>

                  {order.status === 'READY' && (
                    <button
                      onClick={() => markServed(order.id)}
                      className="w-full py-2.5 rounded-xl bg-basil hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark as Served
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
