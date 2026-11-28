export type MenuCategory = 'food' | 'drinks' | 'snacks' | 'goods';

export type PaymentMethod = 'cash' | 'qris';

export type OrderStatus = 'verified' | 'pending_qris' | 'cancelled';

export type Language = 'en' | 'id';

export type AppTab = 'register' | 'qris' | 'closing' | 'menu';

export interface BundleConfig {
  unitName: string; // e.g., "Renceng"
  unitsPerBundle: number; // e.g., 10
  bundlePrice: number; // e.g., 18000
}

export interface MenuItem {
  id: string;
  name: string;
  price: number; // Single unit selling price
  category: MenuCategory;
  active: boolean;
  singleUnitName?: string; // e.g., "Sachet", "Pcs"
  costPrice?: number; // Base unit cost (per 1 single unit)
  stockUnits?: number; // Remaining stock in base units (undefined = untracked)
  bundle?: BundleConfig;
}

export interface CartItem {
  cartKey: string; // e.g. "menu_kopi::single" or "menu_kopi::bundle" or "custom_..."
  menuItemId?: string;
  name: string;
  unitLabel?: string; // e.g., "Sachet" or "Renceng (10×)"
  isBundle: boolean;
  unitsPerItem: number; // 1 for single, e.g. 10 for bundle
  price: number; // Selling price per 1 cart qty (single price or bundle price)
  unitCost: number; // Base unit cost (cost per 1 base unit)
  quantity: number;
  isCustom?: boolean;
}

export interface OrderLineItem {
  id: string;
  menuItemId?: string;
  name: string;
  unitLabel?: string;
  isBundle?: boolean;
  unitsPerItem?: number; // 1 for single, 10 for renceng
  price: number; // Selling price per 1 qty
  unitCost?: number; // Cost per 1 base unit
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: number;
  items: OrderLineItem[];
  totalAmount: number;
  totalCost?: number;
  grossProfit?: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: number;
  verifiedAt?: number;
  cancelledAt?: number;
  cashTendered?: number;
  changeGiven?: number;
  note?: string;
}

export interface DailyClosingRecord {
  id: string;
  dateLabel: string;
  closedAt: number;
  cashTotal: number;
  cashCount: number;
  qrisVerifiedTotal: number;
  qrisVerifiedCount: number;
  cancelledCount: number;
  totalVerifiedRevenue: number;
  totalCost?: number;
  grossProfit?: number;
  baseUnitsSold?: number;
}

export interface WarungStoreState {
  schemaVersion?: number;
  menuItems: MenuItem[];
  orders: Order[];
  closingHistory: DailyClosingRecord[];
  nextOrderNumber: number;
  language: Language;
  shiftStartedAt: number;
  warungName: string;
  hasSeenWelcome?: boolean;
}
