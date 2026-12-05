import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Search, ShoppingBag, Plus, Minus, Clock, CheckCircle2, Sparkles,
  UtensilsCrossed, Star, X, Receipt, AlertCircle, Wifi, Tag, Languages, QrCode, ShieldCheck
} from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { subscribeTopic } from '../lib/websocket';
import { formatCurrency, formatTimeAgo } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { VegBadge } from '../components/VegBadge';
import { MenuGroup, MenuItem, Order, PortionSize, PublicMenuPayload } from '../types';

type Lang = 'en' | 'mr';

export function CustomerMenuPage() {
  const [searchParams] = useSearchParams();
  const params = useParams();
  const qrToken = params.qrToken || searchParams.get('t') || '';

  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('hm_lang') === 'mr' ? 'mr' : 'en'));
  const [payload, setPayload] = useState<PublicMenuPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsLive, setWsLive] = useState(false);

  const [mainGroup, setMainGroup] = useState<'ALL' | MenuGroup>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<number | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);

  const [cart, setCart] = useState<Record<string, { item: MenuItem; portion: PortionSize; qty: number; notes: string }>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [placing, setPlacing] = useState(false);
  const [activeTab, setActiveTab] = useState<'menu' | 'orders' | 'feedback'>('menu');

  // Online payment claim state
  const [txnRef, setTxnRef] = useState('');
  const [payClaimAmount, setPayClaimAmount] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [submittingPay, setSubmittingPay] = useState(false);

  // Feedback state
  const [foodRating, setFoodRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [overallRating, setOverallRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const { showToast } = useToast();

  const toggleLanguage = () => {
    const next: Lang = lang === 'en' ? 'mr' : 'en';
    setLang(next);
    localStorage.setItem('hm_lang', next);
  };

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
      if (res.data.activeBill && res.data.activeBill.balanceDue > 0) {
        setPayClaimAmount((prev) => prev || String(res.data.activeBill!.balanceDue));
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
        if (event.eventType === 'ORDER_COMPLETED' && event.order) {
          showToast(
            lang === 'mr'
              ? `तुमची ऑर्डर ${event.order.orderNumber} पूर्ण झाली आहे!`
              : `Order ${event.order.orderNumber} is Completed!`,
            'success'
          );
        } else if (event.eventType === 'ORDER_READY' && event.order) {
          showToast(
            lang === 'mr'
              ? `ऑर्डर ${event.order.orderNumber} तयार आहे!`
              : `Order ${event.order.orderNumber} is Ready!`,
            'success'
          );
        } else if (event.eventType === 'PAYMENT_VERIFIED') {
          showToast(
            lang === 'mr' ? 'तुमचे पेमेंट मॅनेजरने सत्यापित केले आहे!' : 'Your payment has been verified by the Manager!',
            'success'
          );
        } else if (event.eventType === 'BILL_CLOSED') {
          showToast(
            lang === 'mr' ? 'धन्यवाद! तुमचे बिल पूर्ण झाले आहे.' : 'Thank you! Your session bill has been closed.',
            'info'
          );
        }
      },
      setWsLive
    );
  }, [qrToken, loadMenu, showToast, lang]);

  // Subcategories filtered by selected mainGroup (VEG, NON_VEG, DRINKS)
  const visibleSubCategories = useMemo(() => {
    if (!payload) return [];
    const nonRoot = payload.categories.filter(
      (c) => !['VEG', 'NON-VEG', 'DRINKS'].includes(c.name.toUpperCase())
    );
    if (mainGroup === 'DRINKS') {
      return nonRoot.filter((c) => c.mainGroup === 'DRINKS');
    }
    if (mainGroup === 'VEG' || mainGroup === 'NON_VEG') {
      return nonRoot.filter((c) => c.mainGroup !== 'DRINKS');
    }
    return nonRoot;
  }, [payload, mainGroup]);

  const filteredItems = useMemo(() => {
    if (!payload) return [];
    const q = search.trim().toLowerCase();
    return payload.items.filter((item) => {
      if (mainGroup === 'DRINKS') {
        if (item.mainGroup !== 'DRINKS') return false;
      } else if (mainGroup === 'VEG') {
        if (item.mainGroup === 'DRINKS' || item.dietaryType !== 'VEG') return false;
      } else if (mainGroup === 'NON_VEG') {
        if (item.mainGroup === 'DRINKS' || item.dietaryType !== 'NON_VEG') return false;
      }
      if (selectedCategory !== 'ALL' && item.categoryId !== selectedCategory) return false;
      if (q) {
        const hay = `${item.name} ${item.nameMr || ''} ${item.description || ''} ${item.descriptionMr || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payload, mainGroup, selectedCategory, search]);

  const cartEntries = Object.values(cart);
  const cartCount = cartEntries.reduce((acc, e) => acc + e.qty, 0);
  const getEntryUnitPrice = (item: MenuItem, portion: PortionSize) =>
    portion === 'HALF' && item.halfPrice != null ? item.halfPrice : item.price;
  const cartTotal = cartEntries.reduce((acc, e) => acc + getEntryUnitPrice(e.item, e.portion) * e.qty, 0);
  const currency = payload?.restaurant.currencySymbol || '₹';

  const getItemTitle = (item: MenuItem) => (lang === 'mr' && item.nameMr ? item.nameMr : item.name);
  const getItemDesc = (item: MenuItem) => (lang === 'mr' && item.descriptionMr ? item.descriptionMr : item.description || '');
  const getCatLabel = (cat: { name: string; nameMr: string | null }) => (lang === 'mr' && cat.nameMr ? cat.nameMr : cat.name);
  const getHalfLabel = (item: MenuItem) => item.halfOptionLabel || (lang === 'mr' ? 'हाफ' : 'Half');
  const getFullLabel = (item: MenuItem) => item.fullOptionLabel || (lang === 'mr' ? 'फुल' : 'Full');

  const updateCart = (item: MenuItem, delta: number, portion: PortionSize = 'FULL') => {
    if (!item.available && delta > 0) return;
    const key = `${item.id}_${portion}`;
    setCart((prev) => {
      const existing = prev[key];
      const nextQty = (existing?.qty || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return {
        ...prev,
        [key]: { item, portion, qty: nextQty, notes: existing?.notes || '' },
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
          portion: c.portion,
          notes: c.notes || null,
        })),
      });
      setCart({});
      setSpecialInstructions('');
      setCartOpen(false);
      setActiveTab('orders');
      showToast(
        lang === 'mr'
          ? `ऑर्डर ${res.data.orderNumber} स्वयंपाकघरात पाठवली!`
          : `Order ${res.data.orderNumber} sent to kitchen!`,
        'success'
      );
      await loadMenu();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not place order'), 'error');
    } finally {
      setPlacing(false);
    }
  };

  const handleSubmitOnlinePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload?.activeBill) return;
    setSubmittingPay(true);
    try {
      await api.post('/api/public/bills/submit-payment', {
        qrToken,
        amount: Number(payClaimAmount || payload.activeBill.balanceDue),
        referenceNumber: txnRef.trim(),
        notes: payNotes.trim() || null,
      });
      setTxnRef('');
      setPayNotes('');
      showToast(
        lang === 'mr'
          ? 'पेमेंट संदर्भ सबमिट केला. मॅनेजर पडताळणीनंतर बिल अपडेट होईल.'
          : 'Transaction reference submitted! Pending Manager verification.',
        'info'
      );
      await loadMenu();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not submit payment reference'), 'error');
    } finally {
      setSubmittingPay(false);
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
      showToast(lang === 'mr' ? 'तुमच्या अभिप्रायाबद्दल धन्यवाद!' : 'Thank you for your valuable feedback!', 'success');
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
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              {payload.restaurant.logoUrl ? (
                <img
                  src={payload.restaurant.logoUrl}
                  alt={payload.restaurant.restaurantName}
                  className="w-10 h-10 rounded-xl object-cover bg-stone-800 shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-stone-800 flex items-center justify-center text-saffron shrink-0">
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="font-serif text-lg sm:text-xl font-bold leading-tight truncate">
                  {payload.restaurant.restaurantName}
                </h1>
                <p className="text-xs text-stone-300 truncate">
                  {lang === 'mr' ? `टेबल #${payload.table.tableNumber}` : `Table #${payload.table.tableNumber}`} • {payload.table.displayName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Bilingual Language Toggle */}
              <button
                type="button"
                onClick={toggleLanguage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-saffron text-white text-xs font-bold shadow-sm hover:bg-orange-600 transition"
              >
                <Languages className="w-3.5 h-3.5" />
                {lang === 'en' ? 'मराठी' : 'English'}
              </button>

              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-stone-800 text-stone-200">
                <Wifi className={`w-3.5 h-3.5 ${wsLive ? 'text-emerald-400' : 'text-stone-400'}`} />
                {wsLive ? 'Live' : 'Sync'}
              </div>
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
              {lang === 'mr' ? `मेनू (${payload.items.length})` : `Menu (${payload.items.length})`}
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'orders' ? 'bg-saffron text-white' : 'text-stone-300 hover:text-white'
              }`}
            >
              {lang === 'mr' ? `माझ्या ऑर्डर्स (${payload.sessionOrders.length})` : `Orders & Bill (${payload.sessionOrders.length})`}
            </button>
            <button
              onClick={() => setActiveTab('feedback')}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'feedback' ? 'bg-saffron text-white' : 'text-stone-300 hover:text-white'
              }`}
            >
              {lang === 'mr' ? 'अभिप्राय' : 'Feedback'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-4 space-y-4">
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

            {/* Main Category Tabs: ALL / VEG / NON-VEG / DRINKS */}
            <div className="grid grid-cols-4 gap-2 bg-white border border-stone-200 p-1.5 rounded-2xl shadow-sm">
              {[
                { key: 'ALL' as const, en: 'All', mr: 'सर्व' },
                { key: 'VEG' as const, en: 'VEG', mr: 'व्हेज' },
                { key: 'NON_VEG' as const, en: 'NON-VEG', mr: 'नॉन-व्हेज' },
                { key: 'DRINKS' as const, en: 'DRINKS', mr: 'पेये' },
              ].map((g) => (
                <button
                  key={g.key}
                  onClick={() => {
                    setMainGroup(g.key);
                    setSelectedCategory('ALL');
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-bold transition ${
                    mainGroup === g.key
                      ? g.key === 'VEG'
                        ? 'bg-basil text-white'
                        : g.key === 'NON_VEG'
                          ? 'bg-chili text-white'
                          : g.key === 'DRINKS'
                            ? 'bg-sky-700 text-white'
                            : 'bg-cardamom text-sand'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {lang === 'mr' ? g.mr : g.en}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'mr' ? 'बिर्याणी, पनीर, ज्यूस शोधा...' : 'Search biryani, paneer, mocktails...'}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-saffron/40"
              />
            </div>

            {/* Subcategory Chips (shows Cold Drinks, Juices, Water, Mocktails under DRINKS!) */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  selectedCategory === 'ALL'
                    ? 'bg-cardamom text-sand border-cardamom'
                    : 'bg-white text-stone-700 border-stone-200'
                }`}
              >
                {lang === 'mr' ? 'सर्व प्रकार' : mainGroup === 'DRINKS' ? 'All Drinks' : 'All Categories'}
              </button>
              {visibleSubCategories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    selectedCategory === c.id
                      ? 'bg-cardamom text-sand border-cardamom'
                      : 'bg-white text-stone-700 border-stone-200'
                  }`}
                >
                  {getCatLabel(c)}
                </button>
              ))}
            </div>

            {/* Menu Items Grid */}
            {filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-500 text-sm">
                {lang === 'mr' ? 'या विभागात कोणतेही पदार्थ सापडले नाहीत.' : 'No dishes match your filter. Try clearing search or category selection.'}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3.5">
                {filteredItems.map((item) => {
                  const fullQty = cart[`${item.id}_FULL`]?.qty || 0;
                  const halfQty = cart[`${item.id}_HALF`]?.qty || 0;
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
                            alt={getItemTitle(item)}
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
                            {lang === 'mr' ? 'खास' : 'Best'}
                          </span>
                        )}
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <VegBadge type={item.dietaryType} />
                            <span className="text-[11px] font-medium text-stone-500 truncate">
                              {lang === 'mr' && item.categoryNameMr ? item.categoryNameMr : item.categoryName}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="font-semibold text-sm text-cardamom text-left hover:text-saffron line-clamp-1"
                          >
                            {getItemTitle(item)}
                          </button>
                          <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                            {getItemDesc(item)}
                          </p>
                        </div>

                        <div className="pt-2 space-y-1.5">
                          {!item.available ? (
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-semibold text-sm tabular-nums">
                                {formatCurrency(item.price, currency)}
                              </span>
                              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-stone-100 text-stone-500">
                                {lang === 'mr' ? 'संपले' : 'Out of Stock'}
                              </span>
                            </div>
                          ) : item.halfPrice != null ? (
                            <div className="space-y-1.5">
                              {/* First Option / Half */}
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-mono font-semibold tabular-nums">
                                  {getHalfLabel(item)}: {formatCurrency(item.halfPrice, currency)}
                                </span>
                                {halfQty === 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => updateCart(item, 1, 'HALF')}
                                    className="px-2.5 py-1 rounded-lg bg-orange-50 text-saffron border border-orange-200 hover:bg-saffron hover:text-white text-[11px] font-bold transition"
                                  >
                                    + {getHalfLabel(item)}
                                  </button>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5 bg-saffron text-white rounded-lg px-2 py-0.5">
                                    <button type="button" onClick={() => updateCart(item, -1, 'HALF')}><Minus className="w-3 h-3" /></button>
                                    <span className="text-xs font-bold tabular-nums">{halfQty}</span>
                                    <button type="button" onClick={() => updateCart(item, 1, 'HALF')}><Plus className="w-3 h-3" /></button>
                                  </div>
                                )}
                              </div>
                              {/* Second Option / Full */}
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-mono font-semibold tabular-nums">
                                  {getFullLabel(item)}: {formatCurrency(item.price, currency)}
                                </span>
                                {fullQty === 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => updateCart(item, 1, 'FULL')}
                                    className="px-2.5 py-1 rounded-lg bg-orange-50 text-saffron border border-orange-200 hover:bg-saffron hover:text-white text-[11px] font-bold transition"
                                  >
                                    + {getFullLabel(item)}
                                  </button>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5 bg-saffron text-white rounded-lg px-2 py-0.5">
                                    <button type="button" onClick={() => updateCart(item, -1, 'FULL')}><Minus className="w-3 h-3" /></button>
                                    <span className="text-xs font-bold tabular-nums">{fullQty}</span>
                                    <button type="button" onClick={() => updateCart(item, 1, 'FULL')}><Plus className="w-3 h-3" /></button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="font-mono font-semibold text-sm tabular-nums">
                                  {formatCurrency(item.price, currency)}
                                </span>
                                <span className="text-[10px] text-stone-400 block">
                                  ~{item.preparationTimeMins} {lang === 'mr' ? 'मिनिटे' : 'mins'}
                                </span>
                              </div>
                              {fullQty === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => updateCart(item, 1, 'FULL')}
                                  className="px-3.5 py-1.5 rounded-xl bg-orange-50 text-saffron border border-orange-200 hover:bg-saffron hover:text-white text-xs font-bold transition"
                                >
                                  {lang === 'mr' ? '+ जोडा' : '+ Add'}
                                </button>
                              ) : (
                                <div className="inline-flex items-center gap-2 bg-saffron text-white rounded-xl px-2 py-1">
                                  <button
                                    type="button"
                                    onClick={() => updateCart(item, -1, 'FULL')}
                                    className="p-0.5 hover:bg-white/20 rounded"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="text-xs font-bold tabular-nums min-w-[16px] text-center">
                                    {fullQty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateCart(item, 1, 'FULL')}
                                    className="p-0.5 hover:bg-white/20 rounded"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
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
                  {lang === 'mr' ? 'सक्रिय टेबल सेशन' : 'Active Table Session'}{' '}
                  {payload.table.activeSessionCode ? `(${payload.table.activeSessionCode})` : ''}
                </p>
                <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  {lang === 'mr' ? 'एकूण रक्कम: ' : 'Running Total: '}
                  {formatCurrency(payload.activeBill?.grandTotal ?? sessionRunningTotal, currency)}
                </p>
                {payload.activeBill && (
                  <p className="text-xs text-stone-600 mt-0.5">
                    Bill #{payload.activeBill.billNumber} • GST {payload.activeBill.gstPercentage}% • Status:{' '}
                    <span className="font-semibold">{payload.activeBill.paymentStatus}</span>
                  </p>
                )}
              </div>
              <Receipt className="w-8 h-8 text-saffron shrink-0" />
            </div>

            {/* Online Bill Payment QR & Transaction Reference Section */}
            {payload.activeBill && payload.activeBill.billStatus === 'OPEN' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-saffron" />
                    <h3 className="font-serif text-lg font-bold">
                      {lang === 'mr' ? 'ऑनलाइन बिल पेमेंट (UPI QR)' : 'Online Bill Payment (UPI QR)'}
                    </h3>
                  </div>
                  <span className="font-mono font-bold text-sm text-chili">
                    {lang === 'mr' ? 'येणे बाकी: ' : 'Due: '}
                    {formatCurrency(payload.activeBill.balanceDue, currency)}
                  </span>
                </div>

                {payload.activeBill.balanceDue > 0 ? (
                  <>
                    <div className="flex flex-col sm:flex-row items-center gap-5 bg-stone-50 rounded-2xl p-4 border border-stone-200">
                      <div className="p-2 bg-white rounded-xl border border-stone-200 shrink-0 shadow-sm">
                        <img
                          src="/images/maitri-payment-qr.jpeg"
                          alt="Hotel Maitri Static UPI Payment QR"
                          className="w-40 h-40 object-contain rounded-lg"
                        />
                      </div>
                      <div className="text-xs text-stone-600 space-y-1.5 text-center sm:text-left">
                        <div className="font-bold text-sm text-cardamom">
                          {lang === 'mr'
                            ? 'कोणत्याही UPI अ‍ॅपने QR कोड स्कॅन करून पेमेंट करा.'
                            : 'Scan QR using any UPI app to pay.'}
                        </div>
                        <div>
                          Bill No: <span className="font-mono font-bold text-cardamom">{payload.activeBill.billNumber}</span>
                        </div>
                        <div>
                          UPI ID:{' '}
                          <span className="font-mono font-semibold text-cardamom">
                            {payload.restaurant.upiId || 'adityaburkul47-1@okhdfcbank'}
                          </span>
                        </div>
                        <div>
                          {lang === 'mr' ? 'येणे बाकी रक्कम:' : 'Outstanding Amount:'}{' '}
                          <span className="font-mono font-bold text-chili text-sm">
                            {formatCurrency(payload.activeBill.balanceDue, currency)}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                          {lang === 'mr'
                            ? 'हा स्टॅटिक QR आहे. पेमेंट केल्यानंतर खालील ट्रान्झॅक्शन संदर्भ (UTR) नंबर भरा; मॅनेजर पडताळणीनंतर पेमेंट पूर्ण होईल.'
                            : 'Static UPI QR: enter your UPI Transaction Reference (UTR) below after paying. Bill is marked PAID only after Manager verification.'}
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleSubmitOnlinePayment} className="grid sm:grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="block text-xs font-semibold text-stone-600 mb-1">
                          {lang === 'mr' ? `भरलेली रक्कम (${currency})` : `Amount Paid (${currency})`}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          required
                          value={payClaimAmount}
                          onChange={(e) => setPayClaimAmount(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-600 mb-1">
                          {lang === 'mr' ? 'UPI / ट्रान्झॅक्शन संदर्भ (UTR)' : 'Transaction Reference / UTR'}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={4}
                          value={txnRef}
                          onChange={(e) => setTxnRef(e.target.value)}
                          placeholder="e.g. 409812345678"
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm font-mono"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submittingPay}
                        className="py-2.5 px-4 rounded-xl bg-saffron hover:bg-orange-700 text-white font-bold text-xs"
                      >
                        {submittingPay
                          ? 'Submitting...'
                          : lang === 'mr'
                            ? 'संदर्भ सबमिट करा'
                            : 'Submit Reference'}
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-sm font-bold text-basil bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    <ShieldCheck className="w-5 h-5" />
                    {lang === 'mr' ? 'संपूर्ण बिल पेमेंट सत्यापित झाले आहे!' : 'Full bill payment verified!'}
                  </div>
                )}

                {payload.activeBill.payments.length > 0 && (
                  <div className="border-t border-stone-100 pt-3 space-y-1.5">
                    <div className="text-xs font-bold text-stone-600">
                      {lang === 'mr' ? 'पेमेंट नोंदी' : 'Payment Records'}
                    </div>
                    {payload.activeBill.payments.map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-xs bg-stone-50 rounded-lg px-3 py-2">
                        <div>
                          <span className="font-mono font-bold">{formatCurrency(p.amount, currency)}</span> • {p.paymentMethod}
                          {p.referenceNumber ? ` (Ref: ${p.referenceNumber})` : ''}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            p.gatewayStatus === 'GATEWAY_PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {p.gatewayStatus === 'GATEWAY_PENDING'
                            ? lang === 'mr'
                              ? 'मॅनेजर पडताळणी प्रलंबित'
                              : 'Pending Manager Verification'
                            : lang === 'mr'
                              ? 'सत्यापित'
                              : 'Verified'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {payload.sessionOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-saffron mx-auto" />
                <h3 className="font-semibold text-base">
                  {lang === 'mr' ? 'अद्याप कोणतीही ऑर्डर नाही' : 'No orders placed yet'}
                </h3>
                <p className="text-xs text-stone-500">
                  {lang === 'mr' ? 'मेनूमधून आवडते पदार्थ निवडा.' : 'Add delicious dishes from the menu to start your table session.'}
                </p>
                <button
                  onClick={() => setActiveTab('menu')}
                  className="mt-2 px-4 py-2 rounded-xl bg-saffron text-white text-xs font-semibold"
                >
                  {lang === 'mr' ? 'मेनू पहा' : 'Browse Menu'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {payload.sessionOrders.map((order) => (
                  <div
                    key={order.id}
                    className={`bg-white rounded-2xl border p-4 shadow-sm space-y-3 ${
                      order.status === 'COMPLETED' ? 'border-basil/50' : 'border-stone-200'
                    }`}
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
                          order.status === 'COMPLETED' || order.status === 'READY'
                            ? 'bg-emerald-100 text-emerald-800'
                            : order.status === 'PREPARING'
                              ? 'bg-orange-100 text-orange-800'
                              : order.status === 'SERVED'
                                ? 'bg-stone-100 text-stone-700'
                                : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {order.status === 'COMPLETED' && lang === 'mr' ? 'पूर्ण झाले (COMPLETED)' : order.status}
                      </span>
                    </div>

                    <div className="divide-y divide-stone-100 text-sm">
                      {order.items.map((it) => (
                        <div key={it.id} className="py-1.5 flex justify-between">
                          <span>
                            <span className="font-semibold">{it.quantity}×</span>{' '}
                            {lang === 'mr' && it.itemNameMr ? it.itemNameMr : it.itemName}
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
                      <span className="text-stone-500">{lang === 'mr' ? 'ऑर्डर एकूण' : 'Order Subtotal'}</span>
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
                <h3 className="font-serif text-xl font-bold">{lang === 'mr' ? 'धन्यवाद!' : 'Thank You!'}</h3>
                <p className="text-sm text-stone-600">
                  {lang === 'mr'
                    ? 'तुमच्या अभिप्रायामुळे आम्ही सेवा अधिक उत्तम करू शकतो.'
                    : `Your feedback helps ${payload.restaurant.restaurantName} serve you even better.`}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-4">
                <div>
                  <h2 className="font-serif text-xl font-bold">
                    {lang === 'mr' ? 'तुमचा अनुभव कसा होता?' : 'Rate Your Dining Experience'}
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {lang === 'mr'
                      ? `टेबल #${payload.table.tableNumber} साठी अभिप्राय नोंदवा.`
                      : `Available once you have an active order on Table #${payload.table.tableNumber}.`}
                  </p>
                </div>

                {[
                  { label: lang === 'mr' ? 'जेवणाची चव' : 'Food Quality', val: foodRating, set: setFoodRating },
                  { label: lang === 'mr' ? 'सेवा आणि तत्परता' : 'Service Speed & Courtesy', val: serviceRating, set: setServiceRating },
                  { label: lang === 'mr' ? 'एकूण अनुभव' : 'Overall Experience', val: overallRating, set: setOverallRating },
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
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    {lang === 'mr' ? 'तुमचे नाव (ऐच्छिक)' : 'Your Name (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Guest name"
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    {lang === 'mr' ? 'सूचना / अभिप्राय (ऐच्छिक)' : 'Comments (Optional)'}
                  </label>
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
                  {lang === 'mr' ? 'अभिप्राय पाठवा' : 'Submit Feedback'}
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
                <div className="text-xs text-stone-300">
                  {cartCount} {lang === 'mr' ? 'पदार्थ कार्टमध्ये' : 'item(s) in cart'}
                </div>
                <div className="font-mono font-bold text-sm tabular-nums">
                  {formatCurrency(cartTotal, currency)}
                </div>
              </div>
            </div>
            <span className="text-sm font-bold text-saffron">
              {lang === 'mr' ? 'ऑर्डर तपासा →' : 'Review & Order →'}
            </span>
          </button>
        </div>
      )}

      {/* Dish Detail Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
            {detailItem.imageUrl && (
              <img src={detailItem.imageUrl} alt={getItemTitle(detailItem)} className="w-full h-52 object-cover" />
            )}
            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <VegBadge type={detailItem.dietaryType} />
                    <span className="text-xs text-stone-500">
                      {lang === 'mr' && detailItem.categoryNameMr ? detailItem.categoryNameMr : detailItem.categoryName}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold">{getItemTitle(detailItem)}</h3>
                  {detailItem.nameMr && (
                    <p className="text-xs text-stone-500">
                      {lang === 'mr' ? detailItem.name : detailItem.nameMr}
                    </p>
                  )}
                </div>
                <button onClick={() => setDetailItem(null)} className="p-1.5 rounded-lg bg-stone-100">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-stone-600">{getItemDesc(detailItem)}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="font-mono text-base font-bold tabular-nums">
                  {detailItem.halfPrice ? (
                    <span>
                      {getHalfLabel(detailItem)} {formatCurrency(detailItem.halfPrice, currency)} •{' '}
                      {getFullLabel(detailItem)} {formatCurrency(detailItem.price, currency)}
                    </span>
                  ) : (
                    formatCurrency(detailItem.price, currency)
                  )}
                </div>
                {detailItem.available ? (
                  <div className="flex gap-2">
                    {detailItem.halfPrice != null && (
                      <button
                        onClick={() => {
                          updateCart(detailItem, 1, 'HALF');
                          setDetailItem(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-orange-50 border border-orange-200 text-saffron text-xs font-bold"
                      >
                        + {getHalfLabel(detailItem)}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        updateCart(detailItem, 1, 'FULL');
                        setDetailItem(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-saffron text-white text-xs font-semibold"
                    >
                      {detailItem.halfPrice != null
                        ? `+ ${getFullLabel(detailItem)}`
                        : lang === 'mr'
                          ? 'कार्टमध्ये जोडा'
                          : 'Add to Cart'}
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-stone-500">
                    {lang === 'mr' ? 'सध्या उपलब्ध नाही' : 'Currently Out of Stock'}
                  </span>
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
              <h3 className="font-serif text-xl font-bold">
                {lang === 'mr'
                  ? `तुमची ऑर्डर (टेबल #${payload.table.tableNumber})`
                  : `Your Order (Table #${payload.table.tableNumber})`}
              </h3>
              <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-lg bg-stone-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-stone-100">
              {cartEntries.map(({ item, portion, qty }) => {
                const uPrice = getEntryUnitPrice(item, portion);
                const portionLabel =
                  item.halfPrice != null
                    ? ` (${portion === 'HALF' ? getHalfLabel(item) : getFullLabel(item)})`
                    : '';
                return (
                  <div key={`${item.id}_${portion}`} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <VegBadge type={item.dietaryType} />
                        <span className="font-semibold text-sm truncate">
                          {getItemTitle(item)}{portionLabel}
                        </span>
                      </div>
                      <div className="text-xs text-stone-500 font-mono tabular-nums mt-0.5">
                        {formatCurrency(uPrice, currency)} × {qty} ={' '}
                        {formatCurrency(uPrice * qty, currency)}
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-2 bg-stone-100 rounded-xl px-2 py-1">
                      <button onClick={() => updateCart(item, -1, portion)} className="p-1">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold tabular-nums">{qty}</span>
                      <button onClick={() => updateCart(item, 1, portion)} className="p-1">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                {lang === 'mr' ? 'खास सूचना (ऐच्छिक)' : 'Special Cooking Instructions (Optional)'}
              </label>
              <input
                type="text"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder={lang === 'mr' ? 'उदा. कमी तिखट, जैन...' : 'e.g., Jain preparation, less spicy, extra raita...'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                {lang === 'mr' ? 'मोबाईल नंबर (ऐच्छिक)' : 'Mobile Number (Optional — for Loyalty Points)'}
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
              <span className="text-sm font-medium text-stone-600">
                {lang === 'mr' ? 'ऑर्डर एकूण (GST शिवाय)' : 'Order Subtotal (Excl. GST)'}
              </span>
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
              {placing
                ? lang === 'mr'
                  ? 'ऑर्डर पाठवत आहे...'
                  : 'Sending to Kitchen...'
                : lang === 'mr'
                  ? `ऑर्डर द्या (${formatCurrency(cartTotal, currency)})`
                  : `Place Order (${formatCurrency(cartTotal, currency)})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
