export type OrderStatus =
  | 'new'
  | 'payment_pending'
  | 'dispatched'
  | 'cancelled'
  | 'expired';

export type PaymentStatus =
  | 'creating'
  | 'pending'
  | 'paid'
  | 'not_required'
  | 'expired'
  | 'cancelled'
  | 'refunded';

export type DiscountType = 'percentage' | 'fixed';

export type OrderFilter =
  | 'new'
  | 'old'
  | 'fulfilled'
  | 'in_progress'
  | 'created'
  | 'paid'
  | 'cod';

export interface ProductImage {
  id?: string;
  url: string;
}

export interface Product {
  id: string;
  name: string;
  amount: string;
  description: string;
  category: string;
  quantity: number;
  images?: ProductImage[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  startsAt: string | null;
  expiresAt: string | null;
  usageLimit: number | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DashboardSummary {
  totalIncome: number;
  totalProducts: number;
  newOrders: number;
  pendingOrders: number;
  dispatchedOrders: number;
}

export interface WeeklyGraphPoint {
  date: string;
  orderCount: number;
  income: number;
}

export interface RecentOrder {
  id: string;
  customerName?: string;
  customer?: { name?: string; email?: string };
  amount?: number | string;
  currency?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  createdAt?: string;
}

export interface RecentTransaction {
  id: string;
  orderId?: string;
  customerName?: string;
  customer?: { name?: string };
  amount?: number | string;
  currency?: string;
  paymentState?: string;
  paymentMode?: string;
  createdAt?: string;
}

export interface DashboardData {
  summary: DashboardSummary;
  weeklyGraph: WeeklyGraphPoint[];
  recentOrders: {
    items?: RecentOrder[];
    data?: RecentOrder[];
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
    hasMore?: boolean;
  };
  recentTransactions: {
    items?: RecentTransaction[];
    data?: RecentTransaction[];
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
    hasMore?: boolean;
  };
}

export interface OrderLineItem {
  id?: string;
  name?: string;
  productName?: string;
  quantity?: number;
  amount?: number | string;
  price?: number | string;
}

export interface AdminOrder {
  id: string;
  customerName?: string;
  customer?: { name?: string; email?: string; phone?: string };
  email?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  paymentMode?: string | null;
  amount?: number | string;
  total?: number | string;
  currency?: string;
  items?: OrderLineItem[];
  lineItems?: OrderLineItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminPayment {
  id: string;
  orderId?: string;
  order?: { id?: string };
  customerName?: string;
  customer?: { name?: string };
  amount?: number | string;
  currency?: string;
  paymentState?: string;
  paymentMode?: string | null;
  createdAt?: string;
  paidAt?: string | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
}
