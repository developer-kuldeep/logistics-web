import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, effect, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { Order, OrderStatus, PaginatedResponse } from '../models/types';
import { AuthService } from './auth.service';
import { ProductService } from './product.service';

export interface OrdersQuery {
  status?: OrderStatus | '';
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  mine?: boolean;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly productService = inject(ProductService);
  private readonly cache = new Map<string, PaginatedResponse<Order>>();

  constructor() {
    // Scope cached orders strictly to the active user session.
    effect(() => {
      this.auth.user();
      this.cache.clear();
    });
  }

  getCached(query: OrdersQuery = {}): PaginatedResponse<Order> | undefined {
    return this.cache.get(this.cacheKey(query));
  }

  createOrder(
    items: Array<{ sku: string; qty: number }>
  ): Observable<{ success: boolean; message: string; data: Order }> {
    return this.http
      .post<{ success: boolean; message: string; data: Order }>(
        `${API_BASE_URL}/orders`,
        { items }
      )
      .pipe(tap(() => this.invalidateRelatedCaches()));
  }

  getOrders(query: OrdersQuery = {}): Observable<PaginatedResponse<Order>> {
    let params = new HttpParams();
    if (query.status) params = params.set('status', query.status);
    if (query.from) params = params.set('from', query.from);
    if (query.to) params = params.set('to', query.to);
    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));
    if (query.mine) params = params.set('mine', 'true');

    const key = this.cacheKey(query);
    return this.http
      .get<PaginatedResponse<Order>>(`${API_BASE_URL}/orders`, { params })
      .pipe(tap((res) => this.cache.set(key, res)));
  }

  cancelOrder(id: number): Observable<{ success: boolean; message: string; data: Order }> {
    return this.http
      .post<{ success: boolean; message: string; data: Order }>(
        `${API_BASE_URL}/orders/${id}/cancel`,
        {}
      )
      .pipe(tap(() => this.invalidateRelatedCaches()));
  }

  confirmOrder(id: number): Observable<{ success: boolean; message: string; data: Order }> {
    return this.http
      .post<{ success: boolean; message: string; data: Order }>(
        `${API_BASE_URL}/orders/${id}/confirm`,
        {}
      )
      .pipe(tap(() => this.cache.clear()));
  }

  private invalidateRelatedCaches(): void {
    this.cache.clear();
    this.productService.invalidateCache();
  }

  private cacheKey(query: OrdersQuery): string {
    const userId = this.auth.user()?.id ?? 0;
    return `${userId}|${query.status ?? ''}|${query.from ?? ''}|${query.to ?? ''}|${
      query.page ?? 1
    }|${query.limit ?? 10}|${Boolean(query.mine)}`;
  }
}
