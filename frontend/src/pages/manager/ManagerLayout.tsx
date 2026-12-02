import React, { useState } from 'react';
import {
  LayoutDashboard, UtensilsCrossed, Grid3X3, Receipt, BarChart3,
  Users, Tag, MessageSquare, Settings, LogOut, Menu, X, Wifi, ChefHat, TabletSmartphone, ClipboardList
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export type ManagerSection =
  | 'overview'
  | 'tables'
  | 'orders'
  | 'billing'
  | 'menu'
  | 'analytics'
  | 'staff'
  | 'offers'
  | 'feedback'
  | 'settings';

const NAV_ITEMS: { id: ManagerSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tables', label: 'Tables & QR Codes', icon: Grid3X3 },
  { id: 'orders', label: 'Live Orders', icon: ClipboardList },
  { id: 'billing', label: 'Billing & Payments', icon: Receipt },
  { id: 'menu', label: 'Menu & Categories', icon: UtensilsCrossed },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'staff', label: 'Staff & Audit Logs', icon: Users },
  { id: 'offers', label: 'Offers & Discounts', icon: Tag },
  { id: 'feedback', label: 'Customer Feedback', icon: MessageSquare },
  { id: 'settings', label: 'Restaurant Settings', icon: Settings },
];

export function ManagerLayout({
  active,
  onSelect,
  wsConnected,
  restaurantName,
  children,
}: {
  active: ManagerSection;
  onSelect: (s: ManagerSection) => void;
  wsConnected: boolean;
  restaurantName: string;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-stone-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-saffron text-white flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif font-bold text-base text-sand leading-tight">{restaurantName}</div>
            <div className="text-[11px] text-stone-400">Manager Console</div>
          </div>
        </div>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-stone-400">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelect(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-saffron text-white shadow-sm'
                  : 'text-stone-300 hover:bg-stone-800/80 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-stone-800 space-y-1">
          <div className="px-3.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
            Floor Portals
          </div>
          <Link
            to="/chef"
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-stone-300 hover:bg-stone-800"
          >
            <ChefHat className="w-4 h-4 text-saffron" />
            Open Chef KDS
          </Link>
          <Link
            to="/waiter"
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-stone-300 hover:bg-stone-800"
          >
            <TabletSmartphone className="w-4 h-4 text-emerald-400" />
            Open Waiter POS
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-stone-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-sand truncate">{user?.fullName}</div>
          <div className="text-[11px] text-stone-400">{user?.role}</div>
        </div>
        <button
          onClick={logout}
          className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-sand flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-cardamom shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-cardamom h-full">{navContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-stone-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-stone-200 text-cardamom"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif text-lg sm:text-xl font-bold text-cardamom">
              {NAV_ITEMS.find((n) => n.id === active)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                wsConnected
                  ? 'bg-emerald-50 text-basil border-emerald-200'
                  : 'bg-stone-100 text-stone-500 border-stone-200'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              {wsConnected ? 'Live Sync' : 'Connecting...'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
