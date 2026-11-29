export type UserRole = 'ADMIN' | 'USER';
export type UserAccess = 'VIEW' | 'CREATE';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: number;
  email: string;
  role: UserRole;
  access: UserAccess | null;
  created_at: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  stock_qty: number;
  price: number;
  created_at: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: PaginationMeta;
}

export interface OrderItemDetail {
  id: number;
  product_id: number;
  sku: string | null;
  product_name: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Order {
  id: number;
  user_id: number;
  user_email?: string | null;
  order_number: string;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
  item_count: number;
  distinct_items_count: number;
  items: OrderItemDetail[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}
