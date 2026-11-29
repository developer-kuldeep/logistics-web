import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { CartItem, Product } from '../models/types';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

const CART_STORAGE_PREFIX = 'logistics_cart_';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  private readonly _items = signal<CartItem[]>([]);

  readonly items = this._items.asReadonly();
  readonly itemCount = computed(() =>
    this._items().reduce((sum, item) => sum + item.quantity, 0)
  );
  readonly totalAmount = computed(() => {
    const cents = this._items().reduce(
      (sum, item) => sum + Math.round(Number(item.product.price) * 100) * item.quantity,
      0
    );
    return Number((cents / 100).toFixed(2));
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user) {
        this._items.set([]);
        return;
      }
      this._items.set(this.loadForUser(user.id));
    });
  }

  addProduct(product: Product, quantity = 1): void {
    if (!this.auth.canCreateOrder()) {
      this.toast.error('CREATE access is required to modify the cart.');
      return;
    }

    if (product.stock_qty <= 0) {
      this.toast.error(`${product.name} is out of stock.`);
      return;
    }

    const parsedQty = Math.floor(Number(quantity));
    if (!Number.isFinite(parsedQty) || parsedQty < 1) {
      this.toast.error('Quantity must be at least 1.');
      return;
    }

    const safeQty = parsedQty;
    const current = this._items();
    const existing = current.find((i) => i.product.id === product.id);
    const nextQty = (existing?.quantity ?? 0) + safeQty;

    if (nextQty > product.stock_qty) {
      this.toast.error(
        `Cannot add ${nextQty} of ${product.sku}; only ${product.stock_qty} in stock.`
      );
      return;
    }

    if (existing) {
      this.setItems(
        current.map((i) =>
          i.product.id === product.id ? { product, quantity: nextQty } : i
        )
      );
    } else {
      this.setItems([...current, { product, quantity: safeQty }]);
    }

    this.toast.success(`Added ${safeQty} × ${product.sku} to cart.`);
  }

  updateQuantity(productId: number, quantity: number): void {
    const parsed = Math.floor(Number(quantity));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      this.removeProduct(productId);
      return;
    }

    const item = this._items().find((i) => i.product.id === productId);
    if (!item) return;

    if (parsed > item.product.stock_qty) {
      this.toast.error(
        `Maximum available stock for ${item.product.sku} is ${item.product.stock_qty}.`
      );
      this.setItems(
        this._items().map((i) =>
          i.product.id === productId ? { ...i, quantity: item.product.stock_qty } : i
        )
      );
      return;
    }

    this.setItems(
      this._items().map((i) =>
        i.product.id === productId ? { ...i, quantity: parsed } : i
      )
    );
  }

  removeProduct(productId: number): void {
    this.setItems(this._items().filter((i) => i.product.id !== productId));
  }

  clear(): void {
    this.setItems([]);
  }

  private setItems(items: CartItem[]): void {
    this._items.set(items);
    const userId = this.auth.user()?.id;
    if (userId) {
      localStorage.setItem(`${CART_STORAGE_PREFIX}${userId}`, JSON.stringify(items));
    }
  }

  private loadForUser(userId: number): CartItem[] {
    try {
      const raw = localStorage.getItem(`${CART_STORAGE_PREFIX}${userId}`);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  }
}
