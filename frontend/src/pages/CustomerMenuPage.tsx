import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Search, ShoppingBag, Plus, Minus, Clock, CheckCircle2, Sparkles,
  UtensilsCrossed, Star, X, Receipt, AlertCircle, Wifi, Tag
} from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { subscribeTopic } from '../lib/websocket';
import { formatCurrency, formatTimeAgo } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { VegBadge } from '../components/VegBadge';
import { MenuItem, Order, PublicMenuPayload } from '../types';

export function CustomerMenuPage() {
  const [searchParams] = useSearchParams();
  const params = useParams();
  const qrToken = params.qrToken || searchParams.get('t') || '';

  const [payload, setPayload] = useState<PublicMenuPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsLive, setWsLive] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<number | 'ALL'>('ALL');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');
  const [search, setSearch] = useState('');
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);

  const [cart, setCart] = useState<Record<number, { item: MenuItem; qty: number; notes: string }>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [placing, setPlacing] = useState(false);
  const [activeTab, setActiveTab] = useState<'menu' | 'orders' | 'feedback'>('menu');

  // Feedback state
  const [foodRating, setFoodRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [overallRating, setOverallRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const { showToast } = useToast();

  const loadMenu = useCallback(async () => {
    if (!qrToken) {
      setError('Missing Table QR token. Please scan the QR code placed on your table.');
      setLoading(false);
      return;
    }
    try {
      const res = await api.get<PublicMenuPayload>(`/api/public/menu/${encodeURIComponent(qrToken)}`);
      setPayload(res.data);
      if (res.data.sessionOrders.length === 0) {
        setFeedbackSubmitted(false);
      }
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load menu for this table.'));
    } finally {
      setLoading(false);
    }
  }, [qrToken]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    if (!qrToken) return;
    return subscribeTopic(
      `/topic/table/${qrToken}`,
      (event) => {
        void loadMenu();
        if (event.eventType === 'ORDER_READY' && event.order) {
          showToast(`Order ${event.order.orderNumber} is Ready!`, 'success');
        } else if (event.eventType === 'BILL_CLOSED') {
          showToast('Thank you! Your session bill has been closed.', 'info');
        }
      },
      setWsLive
    );
  }, [qrToken, loadMenu, showToast]);

  const filteredItems = useMemo(() => {
    if (!payload) return [];
    const q = search.trim().toLowerCase();
    return payload.items.filter((item) => {
      if (selectedCategory !== 'ALL' && item.categoryId !== selectedCategory) return false;
      if (dietFilter !== 'ALL' && item.dietaryType !== dietFilter) return false;
      if (q && !item.name.toLowerCase().includes(q) && !(item.description || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [payload, selectedCategory, dietFilter, search]);

  const cartEntries = Object.values(cart);
  const cartCount = cartEntries.reduce((acc, e) => acc + e.qty, 0);
  const cartTotal = cartEntries.reduce((acc, e) => acc + e.item.price * e.qty, 0);
  const currency = payload?.restaurant.currencySymbol || '₹';

  const updateCart = (item: MenuItem, delta: number) => {
    if (!item.available && delta > 0) return;
    setCart((prev) => {
      const existing = prev[item.id];
      const nextQty = (existing?.qty || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      }
      return {
        ...prev,
        [item.id]: { item, qty: nextQty, notes: existing?.notes || '' },
      };
    });
  };

  const handlePlaceOrder = async () => {
    if (cartEntries.length === 0) return;
    setPlacing(true);
    try {
      const idempotencyKey = `qr-${qrToken}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await api.post<Order>('/api/public/orders', {
        qrToken,
        idempotencyKey,
        specialInstructions: specialInstructions.trim() || null,
        customerPhone: customerPhone.trim() || null,
        items: cartEntries.map((c) => ({
          menuItemId: c.item.id,
          quantity: c.qty,
          notes: c.notes || null,
        })),
      });
      setCart({});
      setSpecialInstructions('');
      setCartOpen(false);
      setActiveTab('orders');
      showToast(`Order ${res.data.orderNumber} sent to kitchen!`, 'success');
      await loadMenu();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not place order'), 'error');
    } finally {
      setPlacing(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/public/feedback', {
        qrToken,
        foodRating,
        serviceRating,
        overallRating,
        comment: feedbackComment.trim() || null,
        customerName: customerName.trim() || null,
      });
      setFeedbackSubmitted(true);
      showToast('Thank you for your valuable feedback!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not submit feedback'), 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-saffron border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-stone-600">Loading your table menu...</p>
        </div>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-stone-200 p-6 text-center space-y-3 shadow-sm">
          <AlertCircle className="w-10 h-10 text-chili mx-auto" />
          <h2 className="font-serif text-xl font-bold">Table QR Not Found</h2>
          <p className="text-sm text-stone-600">{error}</p>
        </div>
      </div>
    );
  }

  const sessionRunningTotal = payload.sessionOrders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + o.subtotalAmount, 0);

  return (
    <div className="min-h-screen bg-sand pb-28">
      {/* Restaurant Brand Header */}
      <header className="bg-cardamom text-sand px-4 pt-5 pb-4 sticky top-0 z-30 shadow-sm">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {payload.restaurant.logoUrl ? (
                <img
                  src={payload.restaurant.logoUrl}
                  alt={payload.restaurant.restaurantName}
                  className="w-10 h-10 rounded-xl object-cover bg-stone-800"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-stone-800 flex items-center justify-center text-saffron">
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
              )}
              <div>
                <h1 className="font-serif text-lg sm:text-xl font-bold leading-tight">
                  {payload.restaurant.restaurantName}
                </h1>
                <p className="text-xs text-stone-300">
                  Table #{payload.table.tableNumber} • {payload.table.displayName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-stone-800 text-stone-200">
              <Wifi className={`w-3.5 h-3.5 ${wsLive ? 'text-emerald-400' : 'text-stone-400'}`} />
              {wsLive ? 'Live' : 'Sync'}
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="grid grid-cols-3 gap-1.5 mt-4 bg-stone-800/80 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('menu')}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'menu' ? 'bg-saffron text-white' : 'text-stone-300 hover:text-white'
              }`}
            >
              Menu ({payload.items.length})
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'orders' ? 'bg-saffron text-white' : 'text-stone-300 hover:text-white'
              }`}
            >
              My Orders ({payload.sessionOrders.length})
            </button>
            <button
              onClick={() => setActiveTab('feedback')}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'feedback' ? 'bg-saffron text-white' : 'text-stone-300 hover:text-white'
              }`}
            >
              Feedback
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-4 space-y-5">
        {activeTab === 'menu' && (
          <>
            {/* Active Offers Strip */}
            {payload.activeOffers.length > 0 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {payload.activeOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="shrink-0 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-center gap-2.5"
                  >
                    <Tag className="w-4 h-4 text-saffron shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-amber-950">{offer.title}</div>
                      <div className="text-[11px] text-amber-800">
                        {offer.code ? `Code: ${offer.code} • ` : ''}
                        {offer.description}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Search & Dietary Filter */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search biryani, paneer, coffee..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-saffron/40"
                />
              </div>
              <div className="flex gap-1.5 bg-white border border-stone-200 p-1 rounded-xl shrink-0">
                {(['ALL', 'VEG', 'NON_VEG'] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDietFilter(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      dietFilter === d
                        ? d === 'VEG'
                          ? 'bg-basil text-white'
                          : d === 'NON_VEG'
                            ? 'bg-chili text-white'
                            : 'bg-cardamom text-sand'
                        : 'text-stone-600'
                    }`}
                  >
                    {d === 'ALL' ? 'All' : d === 'VEG' ? 'Veg' : 'Non-Veg'}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Chips */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  selectedCategory === 'ALL'
                    ? 'bg-cardamom text-sand border-cardamom'
                    : 'bg-white text-stone-700 border-stone-200'
                }`}
              >
                All Categories
              </button>
              {payload.categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    selectedCategory === c.id
                      ? 'bg-cardamom text-sand border-cardamom'
                      : 'bg-white text-stone-700 border-stone-200'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {/* Menu Items Grid */}
            {filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-500 text-sm">
                No dishes match your filter. Try clearing search or category selection.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3.5">
                {filteredItems.map((item) => {
                  const qtyInCart = cart[item.id]?.qty || 0;
                  return (
                    <div
                      key={item.id}
                      className={`bg-white rounded-2xl border border-stone-200/90 p-3.5 flex gap-3.5 shadow-sm transition ${
                        !item.available ? 'opacity-65' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="w-24 h-24 rounded-xl overflow-hidden bg-stone-100 shrink-0 relative"
                      >
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-400">
                            <UtensilsCrossed className="w-6 h-6" />
                          </div>
                        )}
                        {item.featured && (
                          <span className="absolute top-1.5 left-1.5 bg-saffron text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                            Best
                          </span>
                        )}
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <VegBadge type={item.dietaryType} />
                            <span className="text-[11px] font-medium text-stone-500 truncate">
                              {item.categoryName}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="font-semibold text-sm text-cardamom text-left hover:text-saffron line-clamp-1"
                          >
                            {item.name}
                          </button>
                          <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                            {item.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div>
                            <span className="font-mono font-semibold text-sm tabular-nums">
                              {formatCurrency(item.price, currency)}
                            </span>
                            <span className="text-[10px] text-stone-400 block">
                              ~{item.preparationTimeMins} mins
                            </span>
                          </div>

                          {!item.available ? (
                            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-stone-100 text-stone-500">
                              Out of Stock
                            </span>
                          ) : qtyInCart === 0 ? (
                            <button
                              type="button"
                              onClick={() => updateCart(item, 1)}
                              className="px-3.5 py-1.5 rounded-xl bg-orange-50 text-saffron border border-orange-200 hover:bg-saffron hover:text-white text-xs font-bold transition"
                            >
                              + Add
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-2 bg-saffron text-white rounded-xl px-2 py-1">
                              <button
                                type="button"
                                onClick={() => updateCart(item, -1)}
                                className="p-0.5 hover:bg-white/20 rounded"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-bold tabular-nums min-w-[16px] text-center">
                                {qtyInCart}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCart(item, 1)}
                                className="p-0.5 hover:bg-white/20 rounded"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            {/* Active Session Running Total Card */}
            <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between shadow-sm">
              <div>
                <p className="text-xs text-stone-500 font-medium">
                  Active Table Session {payload.table.activeSessionCode ? `(${payload.table.activeSessionCode})` : ''}
                </p>
                <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  Running Total: {formatCurrency(payload.activeBill?.grandTotal ?? sessionRunningTotal, currency)}
                </p>
                {payload.activeBill && (
                  <p className="text-xs text-stone-600 mt-0.5">
                    Bill #{payload.activeBill.billNumber} • GST {payload.activeBill.gstPercentage}% included • Status:{' '}
                    <span className="font-semibold">{payload.activeBill.paymentStatus}</span>
                  </p>
                )}
              </div>
              <Receipt className="w-8 h-8 text-saffron shrink-0" />
            </div>

            {payload.sessionOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-saffron mx-auto" />
                <h3 className="font-semibold text-base">No orders placed yet</h3>
                <p className="text-xs text-stone-500">
                  Add delicious dishes from the menu to start your table session.
                </p>
                <button
                  onClick={() => setActiveTab('menu')}
                  className="mt-2 px-4 py-2 rounded-xl bg-saffron text-white text-xs font-semibold"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {payload.sessionOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-cardamom">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs text-stone-400 ml-2 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTimeAgo(order.createdAt)}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          order.status === 'READY'
                            ? 'bg-emerald-100 text-emerald-800'
                            : order.status === 'PREPARING'
                              ? 'bg-orange-100 text-orange-800'
                              : order.status === 'SERVED'
                                ? 'bg-stone-100 text-stone-700'
                                : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <div className="divide-y divide-stone-100 text-sm">
                      {order.items.map((it) => (
                        <div key={it.id} className="py-1.5 flex justify-between">
                          <span>
                            <span className="font-semibold">{it.quantity}×</span> {it.itemName}
                          </span>
                          <span className="font-mono tabular-nums text-stone-700">
                            {formatCurrency(it.lineTotal, currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.specialInstructions && (
                      <p className="text-xs bg-stone-50 rounded-lg px-3 py-1.5 text-stone-600">
                        Note: {order.specialInstructions}
                      </p>
                    )}

                    <div className="flex justify-between items-center pt-1 border-t border-stone-100 text-xs">
                      <span className="text-stone-500">Order Subtotal</span>
                      <span className="font-mono font-bold tabular-nums">
                        {formatCurrency(order.subtotalAmount, currency)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'feedback' && (
          <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-sm">
            {feedbackSubmitted ? (
              <div className="text-center py-6 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-basil mx-auto" />
                <h3 className="font-serif text-xl font-bold">Thank You!</h3>
                <p className="text-sm text-stone-600">
                  Your feedback helps {payload.restaurant.restaurantName} serve you even better.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-4">
                <div>
                  <h2 className="font-serif text-xl font-bold">Rate Your Dining Experience</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Available once you have an active order on Table #{payload.table.tableNumber}.
                  </p>
                </div>

                {[
                  { label: 'Food Quality', val: foodRating, set: setFoodRating },
                  { label: 'Service Speed & Courtesy', val: serviceRating, set: setServiceRating },
                  { label: 'Overall Experience', val: overallRating, set: setOverallRating },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{row.label}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => row.set(star)}
                          className="p-1"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= row.val ? 'fill-saffron text-saffron' : 'text-stone-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">Your Name (Optional)</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Guest name"
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">Comments (Optional)</label>
                  <textarea
                    rows={3}
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder="Tell us what you loved or what we can improve..."
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-saffron text-white font-semibold text-sm hover:bg-orange-700 transition"
                >
                  Submit Feedback
                </button>
              </form>
            )}
          </div>
        )}
      </main>

      {/* Sticky Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-40 max-w-3xl mx-auto">
          <button
            onClick={() => setCartOpen(true)}
            className="w-full rounded-2xl bg-cardamom text-sand px-5 py-3.5 shadow-xl flex items-center justify-between border border-stone-700"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-saffron text-white flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-xs text-stone-300">{cartCount} item(s) in cart</div>
                <div className="font-mono font-bold text-sm tabular-nums">
                  {formatCurrency(cartTotal, currency)}
                </div>
              </div>
            </div>
            <span className="text-sm font-bold text-saffron">Review &amp; Order →</span>
          </button>
        </div>
      )}

      {/* Dish Detail Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
            {detailItem.imageUrl && (
              <img src={detailItem.imageUrl} alt={detailItem.name} className="w-full h-52 object-cover" />
            )}
            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <VegBadge type={detailItem.dietaryType} />
                    <span className="text-xs text-stone-500">{detailItem.categoryName}</span>
                  </div>
                  <h3 className="font-serif text-xl font-bold">{detailItem.name}</h3>
                </div>
                <button onClick={() => setDetailItem(null)} className="p-1.5 rounded-lg bg-stone-100">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-stone-600">{detailItem.description}</p>
              <div className="flex items-center justify-between pt-2">
                <span className="font-mono text-lg font-bold tabular-nums">
                  {formatCurrency(detailItem.price, currency)}
                </span>
                {detailItem.available ? (
                  <button
                    onClick={() => {
                      updateCart(detailItem, 1);
                      setDetailItem(null);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-saffron text-white text-sm font-semibold"
                  >
                    Add to Cart
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-stone-500">Currently Out of Stock</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold">Your Order (Table #{payload.table.tableNumber})</h3>
              <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-lg bg-stone-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-stone-100">
              {cartEntries.map(({ item, qty }) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <VegBadge type={item.dietaryType} />
                      <span className="font-semibold text-sm truncate">{item.name}</span>
                    </div>
                    <div className="text-xs text-stone-500 font-mono tabular-nums mt-0.5">
                      {formatCurrency(item.price, currency)} × {qty} ={' '}
                      {formatCurrency(item.price * qty, currency)}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-2 bg-stone-100 rounded-xl px-2 py-1">
                    <button onClick={() => updateCart(item, -1)} className="p-1">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-bold tabular-nums">{qty}</span>
                    <button onClick={() => updateCart(item, 1)} className="p-1">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Special Cooking Instructions (Optional)
              </label>
              <input
                type="text"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="e.g., Jain preparation, less spicy, extra raita..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Mobile Number (Optional — for Loyalty Points)
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>

            <div className="bg-stone-50 rounded-xl p-3.5 flex items-center justify-between">
              <span className="text-sm font-medium text-stone-600">Order Subtotal (Excl. GST)</span>
              <span className="font-mono text-lg font-bold tabular-nums">
                {formatCurrency(cartTotal, currency)}
              </span>
            </div>

            <button
              type="button"
              disabled={placing}
              onClick={handlePlaceOrder}
              className="w-full py-3.5 rounded-xl bg-saffron hover:bg-orange-700 text-white font-bold text-sm transition disabled:opacity-60"
            >
              {placing ? 'Sending to Kitchen...' : `Place Order (${formatCurrency(cartTotal, currency)})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
