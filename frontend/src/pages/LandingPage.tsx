import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, ShieldCheck, ChefHat, TabletSmartphone, QrCode, ArrowRight, Clock, MapPin, Phone } from 'lucide-react';
import { api } from '../lib/api';
import { RestaurantSettings } from '../types';

export function LandingPage() {
  const [restaurant, setRestaurant] = useState<RestaurantSettings | null>(null);

  useEffect(() => {
    api.get<RestaurantSettings>('/api/public/restaurant')
      .then((res) => setRestaurant(res.data))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-sand text-cardamom flex flex-col">
      <header className="border-b border-stone-200/80 bg-white/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cardamom text-sand flex items-center justify-center shadow-sm">
              <UtensilsCrossed className="w-5 h-5 text-saffron" />
            </div>
            <div>
              <span className="font-serif text-xl font-bold tracking-tight block leading-none">
                {restaurant?.restaurantName || 'Hotel Maitri'}
              </span>
              <span className="text-xs text-stone-500">Smart Hospitality Platform</span>
            </div>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-cardamom text-sand px-4 py-2 text-sm font-semibold hover:bg-stone-800 transition"
          >
            Staff Login
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-100/80 border border-amber-200 px-3.5 py-1.5 text-xs font-semibold text-amber-900">
              <span className="w-2 h-2 rounded-full bg-basil animate-pulse" />
              Cloud-Hosted Real-Time Restaurant Operations
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-cardamom leading-[1.12]">
              {restaurant?.restaurantName || 'Hotel Maitri'} — Dining, Kitchen &amp; Billing in Live Sync.
            </h1>
            <p className="text-stone-600 text-base sm:text-lg max-w-2xl leading-relaxed">
              {restaurant?.tagline || 'Authentic culinary craft backed by instant table QR ordering, real-time Kitchen Display alerts, waiter tablet POS, automated session billing, and live business analytics.'}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-saffron text-white px-6 py-3.5 text-sm font-semibold shadow-sm hover:bg-orange-700 transition"
              >
                Open Staff Portal
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {restaurant && (
              <div className="grid sm:grid-cols-3 gap-4 pt-6 border-t border-stone-200/80 text-sm text-stone-600">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-saffron shrink-0 mt-0.5" />
                  <span>{restaurant.address}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-saffron shrink-0 mt-0.5" />
                  <span>{restaurant.contactNumber}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-saffron shrink-0 mt-0.5" />
                  <span>{restaurant.openingHours || '11:00 AM - 11:30 PM'}</span>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-saffron flex items-center justify-center mb-3">
                <QrCode className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-base mb-1">Table QR Ordering</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Guests scan their table QR to browse the live menu, order multiple rounds in one session, and track kitchen status.
              </p>
            </div>
            <div className="rounded-2xl bg-cardamom text-sand border border-stone-800 p-5 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-stone-800 text-saffron flex items-center justify-center mb-3">
                <ChefHat className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-base mb-1">Chef Kitchen Display</h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                Real-time WebSocket tickets with spoken Text-to-Speech announcements and one-tap preparation updates.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-basil flex items-center justify-center mb-3">
                <TabletSmartphone className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-base mb-1">Waiter Tablet POS</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Fast PIN login, visual table map, instant table-side ordering, and food-ready serving alerts.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-brass flex items-center justify-center mb-3">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-base mb-1">Manager Suite</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Combined GST billing, payment reconciliation, live analytics charts, PDF/Excel reports, and staff controls.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
