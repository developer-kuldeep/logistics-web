import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import {
  EMPTY,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  switchMap,
} from 'rxjs';
import { PaginationMeta, Product } from '../../core/models/types';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ProductService } from '../../core/services/product.service';
import { extractErrorMessage } from '../../core/utils/http-error.util';
import {
  blockInvalidNumberKey,
  sanitizeAndSyncIntegerInput,
} from '../../core/utils/number-input.util';
import { ProductFormDialog } from './product-dialog';

interface ProductLoadParams {
  search: string;
  page: number;
  limit: number;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatDialogModule,
  ],
  selector: 'app-products',
  styleUrl: './products.scss',
  templateUrl: './products.html',
})
export class Products implements OnInit {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly productService = inject(ProductService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly products = signal<Product[]>([]);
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
  readonly qtySelection = signal<Record<number, number>>({});
  readonly searchControl = new FormControl('', { nonNullable: true });

  private readonly loadTrigger$ = new Subject<ProductLoadParams>();

  ngOnInit(): void {
    this.searchControl.valueChanges
      .pipe(
        map((term) => term.trim()),
        debounceTime(280),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((term) => {
        this.loadTrigger$.next({
          search: term,
          page: 1,
          limit: this.pagination().limit,
        });
      });

    // switchMap cancels stale search/page HTTP calls so only the latest response wins.
    this.loadTrigger$
      .pipe(
        switchMap(({ search, page, limit }) => {
          const cached = this.productService.getCached({ search, page, limit });
          if (cached) {
            this.products.set(cached.data);
            this.pagination.set(cached.pagination);
            this.hasLoadedOnce.set(true);
          }
          this.loading.set(true);
          this.errorMessage.set(null);
          return this.productService.getProducts({ search, page, limit }).pipe(
            catchError((err: unknown) => {
              this.errorMessage.set(
                extractErrorMessage(err, 'Could not load products.')
              );
              return EMPTY;
            }),
            finalize(() => this.loading.set(false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        this.products.set(res.data);
        this.pagination.set(res.pagination);
        this.hasLoadedOnce.set(true);
      });

    this.loadProducts(1);
  }

  loadProducts(page: number, limit = this.pagination().limit): void {
    this.loadTrigger$.next({
      search: this.searchControl.value.trim(),
      page,
      limit,
    });
  }

  onPageChange(event: PageEvent): void {
    this.loadProducts(event.pageIndex + 1, event.pageSize);
  }

  getSelectedQty(productId: number): number {
    return this.qtySelection()[productId] ?? 1;
  }

  blockInvalidKey(event: KeyboardEvent): void {
    blockInvalidNumberKey(event, false);
  }

  onQtyChange(productId: number, event: Event, maxStock: number): void {
    const input = event.target as HTMLInputElement;
    const clamped = sanitizeAndSyncIntegerInput(input, 1, maxStock || 1);
    this.qtySelection.update((map) => ({ ...map, [productId]: clamped }));
  }

  addToCart(product: Product): void {
    this.cart.addProduct(product, this.getSelectedQty(product.id));
  }

  openProductDialog(product: Product | null = null): void {
    const ref = this.dialog.open(ProductFormDialog, {
      data: product,
      width: '480px',
      maxWidth: '94vw',
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          this.loadProducts(this.pagination().page);
        }
      });
  }
}
