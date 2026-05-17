export type UserRole = 'owner' | 'manager' | 'chef' | 'staff';

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  description?: string;
  logoUrl?: string;
  primaryColor: string;
  currency: string;
  taxRate: number;
  serviceChargeRate: number;
  timezone: string;
  address?: string;
  phone?: string;
  isActive: boolean;
  stripeAccountId?: string;
  stripePublicKey?: string;
  ownerId: string;
  settings: RestaurantSettings;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantSettings {
  features?: {
    preOrdering?: boolean;
    reservations?: boolean;
    callWaiter?: boolean;
    splitBill?: boolean;
  };
  operatingHours?: OperatingHours;
}

export interface OperatingHours {
  [day: string]: { open: string; close: string; closed?: boolean };
}

export interface StaffMember {
  id: string;
  restaurantId: string;
  email: string;
  firstName: string;
  lastName?: string;
  role: UserRole;
  pinCode?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface Table {
  id: string;
  restaurantId: string;
  number: string;
  qrToken: string;
  seats: number;
  section?: string;
  isActive: boolean;
  createdAt: string;
}

export interface MenuCategory {
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  allergens: string[];
  dietaryTags: string[];
  preparationTime: number;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface Customization {
  id: string;
  menuItemId: string;
  name: string;
  type: 'single' | 'multiple';
  isRequired: boolean;
  sortOrder: number;
  createdAt: string;
  options?: CustomizationOption[];
}

export interface CustomizationOption {
  id: string;
  customizationId: string;
  name: string;
  priceAdjustment: number;
  isAvailable: boolean;
  sortOrder: number;
  createdAt: string;
}

export type OrderStatus = 
  | 'pending' 
  | 'confirmed' 
  | 'accepted' 
  | 'preparing' 
  | 'ready_for_pickup' 
  | 'served' 
  | 'cancelled' 
  | 'refund_requested' 
  | 'refunded';

export type PaymentStatus = 'pending' | 'processing' | 'paid' | 'failed' | 'refunded';
export type PaymentMethod = 'card' | 'cash';

export interface Order {
  id: string;
  restaurantId: string;
  tableId: string;
  customerName?: string;
  customerPhone?: string;
  sessionId: string;
  status: OrderStatus;
  subtotal: number;
  taxAmount: number;
  serviceCharge: number;
  tipAmount: number;
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  specialInstructions?: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  customizations: OrderItemCustomization[];
  subtotal: number;
  specialNotes?: string;
}

export interface OrderItemCustomization {
  name: string;
  option: string;
  price: number;
}

export interface Payment {
  id: string;
  orderId: string;
  stripePaymentIntentId?: string;
  amount: number;
  currency: string;
  status: 'succeeded' | 'failed' | 'pending';
  failureCode?: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  activeTables: number;
}

export interface AnalyticsByHour {
  hour: number;
  orders: number;
  revenue: number;
}

export interface TopItem {
  name: string;
  quantity: number;
  revenue: number;
}

export interface DashboardAnalytics {
  summary: AnalyticsSummary;
  byHour: AnalyticsByHour[];
  topItems: TopItem[];
  statusBreakdown: Record<string, number>;
}
