import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, effect, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { PaginatedResponse, Product } from '../models/types';
import { AuthService } from './auth.service';

export interface ProductQuery {
  search?: string;
  page?: number;
  limit?: number;
  inStockOnly?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly cache = new Map<string, PaginatedResponse<Product>>();

  constructor() {
    // Clear cached catalog when active user changes to prevent cross-session leakage.
    effect(() => {
      this.auth.user();
      this.cache.clear();
    });
  }

  getCached(query: ProductQuery = {}): PaginatedResponse<Product> | undefined {
    return this.cache.get(this.cacheKey(query));
  }

  invalidateCache(): void {
    this.cache.clear();
  }

  getProducts(query: ProductQuery = {}): Observable<PaginatedResponse<Product>> {
    let params = new HttpParams();
    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));
    if (query.inStockOnly) params = params.set('inStockOnly', 'true');

    const key = this.cacheKey(query);
    return this.http
      .get<PaginatedResponse<Product>>(`${API_BASE_URL}/products`, { params })
      .pipe(tap((res) => this.cache.set(key, res)));
  }

  createProduct(payload: {
    name: string;
    sku: string;
    stock_qty: number;
    price: number;
  }): Observable<{ success: boolean; message: string; data: Product }> {
    return this.http
      .post<{ success: boolean; message: string; data: Product }>(
        `${API_BASE_URL}/products`,
        payload
      )
      .pipe(tap(() => this.cache.clear()));
  }

  updateProduct(
    id: number,
    payload: Partial<{ name: string; stock_qty: number; price: number }>
  ): Observable<{ success: boolean; message: string; data: Product }> {
    return this.http
      .patch<{ success: boolean; message: string; data: Product }>(
        `${API_BASE_URL}/products/${id}`,
        payload
      )
      .pipe(tap(() => this.cache.clear()));
  }

  deleteProduct(id: number): Observable<{ success: boolean; message: string }> {
    return this.http
      .delete<{ success: boolean; message: string }>(`${API_BASE_URL}/products/${id}`)
      .pipe(tap(() => this.cache.clear()));
  }

  private cacheKey(query: ProductQuery): string {
    return `${query.search?.trim() ?? ''}|${query.page ?? 1}|${query.limit ?? 10}|${Boolean(
      query.inStockOnly
    )}`;
  }
}
