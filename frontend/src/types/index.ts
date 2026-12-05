export type RoleName = 'MANAGER' | 'CHEF' | 'WAITER';
export type TableStatus = 'AVAILABLE' | 'OCCUPIED';
export type OrderSource = 'QR' | 'WAITER';
export type OrderStatus = 'NEW' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'SERVED' | 'CANCELLED';
export type DietaryType = 'VEG' | 'NON_VEG';
export type MenuGroup = 'VEG' | 'NON_VEG' | 'DRINKS';
export type PortionSize = 'FULL' | 'HALF';
export type DiscountType = 'PERCENTAGE' | 'FLAT' | 'BOGO';
export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'OTHER';
export type PaymentStatus = 'PENDING' | 'PARTIAL' | 'PAID';
export type BillStatus = 'OPEN' | 'CLOSED';
export type GatewayStatus = 'MANUAL_RECORDED' | 'GATEWAY_PENDING' | 'GATEWAY_VERIFIED';

export interface AuthUser {
  token: string;
  userId: number;
  username: string;
  fullName: string;
  role: RoleName;
}

export interface RestaurantSettings {
  id: number;
  restaurantName: string;
  tagline: string;
  logoUrl: string;
  address: string;
  contactNumber: string;
  email: string;
  openingHours: string;
  gstNumber: string;
  gstPercentage: number;
  currencySymbol: string;
  menuTheme: string;
  upiId: string;
  upiName: string;
}

export interface RestaurantTable {
  id: number;
  tableNumber: number;
  displayName: string;
  capacity: number;
  qrToken: string;
  qrMenuUrl: string;
  status: TableStatus;
  active: boolean;
  activeSessionId: number | null;
  activeSessionCode: string | null;
  occupiedSince: string | null;
  currentBillAmount: number;
  currentPaymentStatus: string | null;
  activeOrderCount: number;
}

export interface Category {
  id: number;
  name: string;
  nameMr: string | null;
  description: string | null;
  descriptionMr: string | null;
  mainGroup: MenuGroup;
  parentCategoryId: number | null;
  parentCategoryName: string | null;
  sortOrder: number;
  active: boolean;
}

export interface MenuItem {
  id: number;
  categoryId: number;
  categoryName: string;
  categoryNameMr: string | null;
  mainGroup: MenuGroup;
  parentCategoryId: number | null;
  name: string;
  nameMr: string | null;
  description: string | null;
  descriptionMr: string | null;
  price: number;
  halfPrice: number | null;
  halfOptionLabel: string | null;
  fullOptionLabel: string | null;
  imageUrl: string;
  dietaryType: DietaryType;
  available: boolean;
  preparationTimeMins: number;
  featured: boolean;
}

export interface Offer {
  id: number;
  title: string;
  description: string;
  code: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  applicableItemId: number | null;
  applicableItemName: string | null;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface OrderItem {
  id: number;
  menuItemId: number;
  itemName: string;
  itemNameMr: string | null;
  portion: PortionSize;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  notes: string | null;
}

export interface Order {
  id: number;
  orderNumber: string;
  tableId: number;
  tableNumber: number;
  tableDisplayName: string;
  sessionId: number;
  sessionCode: string;
  source: OrderSource;
  waiterName: string | null;
  status: OrderStatus;
  specialInstructions: string | null;
  subtotalAmount: number;
  items: OrderItem[];
  createdAt: string;
  acceptedAt: string | null;
  preparingAt: string | null;
  readyAt: string | null;
  completedAt: string | null;
  servedAt: string | null;
}

export interface BillItem {
  id: number;
  orderId: number;
  orderNumber: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Payment {
  id: number;
  amount: number;
  paymentMethod: PaymentMethod;
  customMethodLabel: string | null;
  referenceNumber: string | null;
  gatewayProvider: string | null;
  gatewayStatus: GatewayStatus;
  recordedByUsername: string;
  verifiedByUsername: string | null;
  verifiedAt: string | null;
  paidAt: string;
  notes: string | null;
}

export interface Bill {
  id: number;
  billNumber: string;
  sessionId: number;
  sessionCode: string;
  tableId: number;
  tableNumber: number;
  tableDisplayName: string;
  subtotal: number;
  discountAmount: number;
  appliedOfferCode: string | null;
  gstPercentage: number;
  gstAmount: number;
  grandTotal: number;
  totalPaid: number;
  balanceDue: number;
  pendingVerificationAmount: number;
  upiPaymentUri: string | null;
  paymentStatus: PaymentStatus;
  billStatus: BillStatus;
  generatedBy: string;
  closedBy: string | null;
  generatedAt: string;
  closedAt: string | null;
  items: BillItem[];
  payments: Payment[];
}

export interface PublicMenuPayload {
  restaurant: RestaurantSettings;
  table: RestaurantTable;
  categories: Category[];
  items: MenuItem[];
  activeOffers: Offer[];
  sessionOrders: Order[];
  activeBill: Bill | null;
}

export interface StaffMember {
  id: number;
  fullName: string;
  username: string;
  email: string | null;
  phone: string | null;
  role: RoleName;
  hasPin: boolean;
  active: boolean;
  createdAt: string;
}

export interface StaffActivity {
  id: number;
  username: string;
  actionType: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
}

export interface FeedbackEntry {
  id: number;
  sessionId: number;
  tableNumber: number;
  foodRating: number;
  serviceRating: number;
  overallRating: number;
  comment: string | null;
  customerName: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  todayRevenue: number;
  totalSales: number;
  totalOrders: number;
  activeOrders: number;
  pendingOrders: number;
  preparingOrders: number;
  readyOrders: number;
  totalTables: number;
  availableTables: number;
  occupiedTables: number;
  averageOrderValue: number;
}

export interface FullAnalyticsResponse {
  rangeLabel: string;
  startDate: string;
  endDate: string;
  financial: {
    totalRevenue: number;
    previousPeriodRevenue: number;
    revenueGrowthPercent: number;
    totalDiscounts: number;
    gstCollected: number;
    averageOrderValue: number;
    cashPayments: number;
    upiPayments: number;
    cardPayments: number;
    otherPayments: number;
    pendingPayments: number;
    totalOrders: number;
    qrOrders: number;
    waiterOrders: number;
    completedOrders: number;
    pendingOrders: number;
  };
  revenueTrend: { label: string; revenue: number; orders: number }[];
  topSellingItems: { name: string; count: number; amount: number }[];
  leastSellingItems: { name: string; count: number; amount: number }[];
  categorySales: { name: string; count: number; amount: number }[];
  peakHours: { hour: number; label: string; orders: number; revenue: number }[];
  tableAnalytics: {
    tableNumber: number;
    displayName: string;
    sessionCount: number;
    avgOccupancyMinutes: number;
    revenue: number;
  }[];
}

export interface WebSocketEvent {
  eventType: string;
  order: Order | null;
  tableId: number | null;
  tableNumber: number | null;
  announcementText: string | null;
  timestamp: string;
}
