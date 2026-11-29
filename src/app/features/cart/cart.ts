import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, exhaustMap, finalize } from 'rxjs';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { ToastService } from '../../core/services/toast.service';
import { extractErrorMessage } from '../../core/utils/http-error.util';
import {
  blockInvalidNumberKey,
  sanitizeAndSyncIntegerInput,
} from '../../core/utils/number-input.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  selector: 'app-cart',
  styleUrl: './cart.scss',
  templateUrl: './cart.html',
})
export class Cart implements OnInit {
  readonly cart = inject(CartService);
  private readonly orderService = inject(OrderService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private readonly placeOrder$ = new Subject<Array<{ sku: string; qty: number }>>();

  ngOnInit(): void {
    // exhaustMap ignores rapid double-clicks while order submission is in flight.
    this.placeOrder$
      .pipe(
        exhaustMap((payload) => {
          this.submitting.set(true);
          this.errorMessage.set(null);
          return this.orderService.createOrder(payload).pipe(
            catchError((err: unknown) => {
              const msg = extractErrorMessage(err, 'Unable to place order.');
              this.errorMessage.set(msg);
              this.toast.error(msg);
              return EMPTY;
            }),
            finalize(() => this.submitting.set(false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        this.cart.clear();
        this.toast.success(`Order ${res.data.order_number} created successfully!`);
        this.router.navigate(['/orders']);
      });
  }

  decrement(productId: number, currentQty: number): void {
    this.cart.updateQuantity(productId, currentQty - 1);
  }

  increment(productId: number, currentQty: number): void {
    this.cart.updateQuantity(productId, currentQty + 1);
  }

  blockInvalidKey(event: KeyboardEvent): void {
    blockInvalidNumberKey(event, false);
  }

  onQtyInput(productId: number, event: Event, maxStock: number): void {
    const input = event.target as HTMLInputElement;
    const clamped = sanitizeAndSyncIntegerInput(input, 1, maxStock || 1);
    this.cart.updateQuantity(productId, clamped);
  }

  placeOrder(): void {
    if (this.submitting()) return;
    const items = this.cart.items();
    if (items.length === 0) return;

    const payload = items.map((i) => ({
      sku: i.product.sku,
      qty: i.quantity,
    }));
    this.placeOrder$.next(payload);
  }
}
