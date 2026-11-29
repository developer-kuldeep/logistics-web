import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, exhaustMap, finalize, switchMap } from 'rxjs';
import { Order, OrderStatus, PaginationMeta } from '../../core/models/types';
import { AuthService } from '../../core/services/auth.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';
import { extractErrorMessage } from '../../core/utils/http-error.util';
import { OrderStatusBadge } from '../../shared/components/status-badge/status-badge';

interface OrderActionPayload {
  type: 'cancel' | 'confirm';
  order: Order;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    OrderStatusBadge,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
  ],
  providers: [provideNativeDateAdapter()],
  selector: 'app-orders',
  styleUrl: './orders.scss',
  templateUrl: './orders.html',
})
export class Orders implements OnInit {
  readonly auth = inject(AuthService);
  private readonly orderService = inject(OrderService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly orders = signal<Order[]>([]);
  readonly pagination = signal<PaginationMeta>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  });
  readonly loading = signal(true);
  readonly hasLoadedOnce = signal(false);
  readonly initialLoading = computed(() => this.loading() && !this.hasLoadedOnce());
  readonly refreshing = computed(() => this.loading() && this.hasLoadedOnce());
  readonly errorMessage = signal<string | null>(null);
  readonly busyOrderId = signal<number | null>(null);
  readonly expandedOrderId = signal<number | null>(null);

  readonly filterForm = this.fb.nonNullable.group({
    status: ['' as OrderStatus | ''],
    from: [null as Date | null],
    to: [null as Date | null],
    mineOnly: [false],
  });

  private readonly loadTrigger$ = new Subject<{ page: number; limit: number }>();
  private readonly actionTrigger$ = new Subject<OrderActionPayload>();

  ngOnInit(): void {
    this.filterForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadOrders(1));

    // switchMap cancels stale filter/pagination requests when filters change quickly.
    this.loadTrigger$
      .pipe(
        switchMap(({ page, limit }) => {
          const { status, from, to, mineOnly } = this.filterForm.getRawValue();
          const query = {
            status: status ?? '',
            from: this.formatLocalDate(from) || undefined,
            to: this.formatLocalDate(to) || undefined,
            page,
            limit,
            mine: Boolean(mineOnly),
          };
          const cached = this.orderService.getCached(query);
          if (cached) {
            this.orders.set(cached.data);
            this.pagination.set(cached.pagination);
            this.hasLoadedOnce.set(true);
          }
          this.loading.set(true);
          this.errorMessage.set(null);
          return this.orderService.getOrders(query).pipe(
            catchError((err: unknown) => {
              this.errorMessage.set(extractErrorMessage(err, 'Failed to load orders.'));
              return EMPTY;
            }),
            finalize(() => this.loading.set(false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        this.orders.set(res.data);
        this.pagination.set(res.pagination);
        this.hasLoadedOnce.set(true);
      });

    // exhaustMap prevents double-click duplicate cancel/confirm submissions.
    this.actionTrigger$
      .pipe(
        exhaustMap(({ type, order }) => {
          this.busyOrderId.set(order.id);
          const request$ =
            type === 'cancel'
              ? this.orderService.cancelOrder(order.id)
              : this.orderService.confirmOrder(order.id);

          return request$.pipe(
            catchError((err: unknown) => {
              const fallback =
                type === 'cancel'
                  ? 'Could not cancel order.'
                  : 'Could not confirm order.';
              this.toast.error(extractErrorMessage(err, fallback));
              return EMPTY;
            }),
            finalize(() => this.busyOrderId.set(null))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        const verb =
          res.data.status === 'CANCELLED'
            ? 'cancelled and stock restored'
            : 'confirmed';
        this.toast.success(`Order ${res.data.order_number} ${verb}.`);
        this.loadOrders(this.pagination().page);
      });

    this.loadOrders(1);
  }

  loadOrders(page: number, limit = this.pagination().limit): void {
    this.loadTrigger$.next({ page, limit });
  }

  onPageChange(event: PageEvent): void {
    this.loadOrders(event.pageIndex + 1, event.pageSize);
  }

  resetFilters(): void {
    this.filterForm.reset(
      { status: '', from: null, to: null, mineOnly: false },
      { emitEvent: false }
    );
    this.loadOrders(1);
  }

  toggleExpand(orderId: number): void {
    this.expandedOrderId.update((current) => (current === orderId ? null : orderId));
  }

  canCancel(order: Order): boolean {
    if (!this.auth.canCreateOrder()) return false;
    return order.status === 'PENDING' || order.status === 'CONFIRMED';
  }

  cancelOrder(order: Order): void {
    if (this.busyOrderId() !== null) return;
    this.actionTrigger$.next({ type: 'cancel', order });
  }

  confirmOrder(order: Order): void {
    if (this.busyOrderId() !== null) return;
    this.actionTrigger$.next({ type: 'confirm', order });
  }

  private formatLocalDate(date: Date | null | undefined): string {
    if (!date || Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
