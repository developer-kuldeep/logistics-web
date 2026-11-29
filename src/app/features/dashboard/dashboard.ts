import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, finalize, forkJoin, switchMap } from 'rxjs';
import { Order, Product } from '../../core/models/types';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { ProductService } from '../../core/services/product.service';
import { OrderStatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    OrderStatusBadge,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  selector: 'app-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly productService = inject(ProductService);
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly hasLoadedOnce = signal(false);
  readonly initialLoading = computed(() => this.loading() && !this.hasLoadedOnce());
  readonly refreshing = computed(() => this.loading() && this.hasLoadedOnce());
  readonly errorMessage = signal<string | null>(null);
  readonly totalProducts = signal(0);
  readonly totalOrders = signal(0);
  readonly lowStockProducts = signal<Product[]>([]);
  readonly recentOrders = signal<Order[]>([]);

  private readonly refresh$ = new Subject<void>();

  ngOnInit(): void {
    this.refresh$
      .pipe(
        switchMap(() => {
          const cachedProducts = this.productService.getCached({ page: 1, limit: 50 });
          const cachedOrders = this.orderService.getCached({ page: 1, limit: 5 });
          if (cachedProducts && cachedOrders) {
            this.applyDashboardData(cachedProducts, cachedOrders);
          }
          this.loading.set(true);
          this.errorMessage.set(null);
          return forkJoin({
            products: this.productService.getProducts({ page: 1, limit: 50 }),
            orders: this.orderService.getOrders({ page: 1, limit: 5 }),
          }).pipe(
            catchError(() => {
              this.errorMessage.set('Unable to load dashboard metrics right now.');
              return EMPTY;
            }),
            finalize(() => this.loading.set(false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ products, orders }) => {
        this.applyDashboardData(products, orders);
      });

    this.refresh();
  }

  refresh(): void {
    this.refresh$.next();
  }

  private applyDashboardData(
    products: { data: Product[]; pagination: { total: number } },
    orders: { data: Order[]; pagination: { total: number } }
  ): void {
    this.totalProducts.set(products.pagination.total);
    this.lowStockProducts.set(
      products.data.filter((p) => p.stock_qty <= 15).slice(0, 5)
    );
    this.totalOrders.set(orders.pagination.total);
    this.recentOrders.set(orders.data);
    this.hasLoadedOnce.set(true);
  }
}
