import { useCallback, useEffect, useState } from 'react';
import { api, getApiErrorMessage } from '../../lib/api';
import { subscribeTopic } from '../../lib/websocket';
import { useToast } from '../../context/ToastContext';
import {
  Bill, Category, DashboardSummary, FeedbackEntry, MenuItem, Offer, Order,
  RestaurantSettings, RestaurantTable, StaffActivity, StaffMember
} from '../../types';
import { ManagerLayout, ManagerSection } from './ManagerLayout';
import { ManagerOverviewTab } from './ManagerOverviewTab';
import { ManagerTablesTab } from './ManagerTablesTab';
import { ManagerOrdersTab } from './ManagerOrdersTab';
import { ManagerBillingTab } from './ManagerBillingTab';
import { ManagerMenuTab } from './ManagerMenuTab';
import { ManagerAnalyticsTab } from './ManagerAnalyticsTab';
import {
  ManagerFeedbackSection, ManagerOffersSection, ManagerSettingsSection, ManagerStaffSection
} from './ManagerOperationsTab';

export function ManagerDashboardPage() {
  const [section, setSection] = useState<ManagerSection>('overview');
  const [wsConnected, setWsConnected] = useState(false);
  const [billingTableId, setBillingTableId] = useState<number | null>(null);

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [activity, setActivity] = useState<StaffActivity[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);

  const { showToast } = useToast();

  const refreshCore = useCallback(async () => {
    try {
      const [sumRes, tblRes, ordRes, catRes, itemRes, billRes, setRes, offerRes] = await Promise.all([
        api.get<DashboardSummary>('/api/manager/analytics/summary'),
        api.get<RestaurantTable[]>('/api/manager/tables'),
        api.get<Order[]>('/api/manager/orders/recent'),
        api.get<Category[]>('/api/manager/categories'),
        api.get<MenuItem[]>('/api/manager/menu-items'),
        api.get<Bill[]>('/api/manager/bills'),
        api.get<RestaurantSettings>('/api/manager/settings'),
        api.get<Offer[]>('/api/manager/offers'),
      ]);
      setSummary(sumRes.data);
      setTables(tblRes.data);
      setRecentOrders(ordRes.data);
      setCategories(catRes.data);
      setMenuItems(itemRes.data);
      setBills(billRes.data);
      setSettings(setRes.data);
      setOffers(offerRes.data);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to sync dashboard data'), 'error');
    }
  }, [showToast]);

  const refreshAdminLists = useCallback(async () => {
    try {
      const [staffRes, actRes, fbRes] = await Promise.all([
        api.get<StaffMember[]>('/api/manager/staff'),
        api.get<StaffActivity[]>('/api/manager/activity'),
        api.get<FeedbackEntry[]>('/api/manager/feedback'),
      ]);
      setStaff(staffRes.data);
      setActivity(actRes.data);
      setFeedback(fbRes.data);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load staff & feedback'), 'error');
    }
  }, [showToast]);

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshCore(), refreshAdminLists()]);
  }, [refreshCore, refreshAdminLists]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    return subscribeTopic(
      '/topic/manager',
      (event) => {
        void refreshCore();
        if (event.eventType === 'ORDER_CREATED' && event.order) {
          showToast(`New Order ${event.order.orderNumber} on Table #${event.tableNumber}`, 'info');
        }
      },
      setWsConnected
    );
  }, [refreshCore, showToast]);

  const currency = settings?.currencySymbol || '₹';

  return (
    <ManagerLayout
      active={section}
      onSelect={setSection}
      wsConnected={wsConnected}
      restaurantName={settings?.restaurantName || 'Hotel Maitri'}
    >
      {section === 'overview' && (
        <ManagerOverviewTab
          summary={summary}
          tables={tables}
          recentOrders={recentOrders}
          currency={currency}
          onNavigate={setSection}
        />
      )}
      {section === 'tables' && (
        <ManagerTablesTab
          tables={tables}
          currency={currency}
          restaurantName={settings?.restaurantName || 'Hotel Maitri'}
          onRefresh={refreshCore}
          onGoToBilling={(tableId) => {
            setBillingTableId(tableId);
            setSection('billing');
          }}
        />
      )}
      {section === 'orders' && (
        <ManagerOrdersTab orders={recentOrders} currency={currency} onRefresh={refreshCore} />
      )}
      {section === 'billing' && (
        <ManagerBillingTab
          tables={tables}
          bills={bills}
          offers={offers}
          settings={settings}
          initialTableId={billingTableId}
          onRefresh={refreshCore}
        />
      )}
      {section === 'menu' && (
        <ManagerMenuTab
          categories={categories}
          items={menuItems}
          currency={currency}
          onRefresh={refreshCore}
        />
      )}
      {section === 'analytics' && <ManagerAnalyticsTab currency={currency} />}
      {section === 'staff' && (
        <ManagerStaffSection staff={staff} activity={activity} onRefresh={refreshAdminLists} />
      )}
      {section === 'offers' && <ManagerOffersSection offers={offers} onRefresh={refreshCore} />}
      {section === 'feedback' && <ManagerFeedbackSection feedback={feedback} />}
      {section === 'settings' && <ManagerSettingsSection settings={settings} onRefresh={refreshCore} />}
    </ManagerLayout>
  );
}
