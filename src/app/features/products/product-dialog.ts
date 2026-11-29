import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { EMPTY, Subject, catchError, exhaustMap, finalize } from 'rxjs';
import { Product } from '../../core/models/types';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import { extractErrorMessage } from '../../core/utils/http-error.util';
import { blockInvalidNumberKey } from '../../core/utils/number-input.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-product-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Update Product' : 'Add New Product' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content class="dialog-content">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Product Name</mat-label>
          <input matInput formControlName="name" />
          @if (form.controls.name.hasError('required')) {
            <mat-error>Product name is required.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>SKU</mat-label>
          <input matInput formControlName="sku" />
          @if (form.controls.sku.hasError('required')) {
            <mat-error>SKU is required.</mat-error>
          }
        </mat-form-field>

        <div class="dialog-two-col">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Stock Quantity</mat-label>
            <input
              matInput
              type="number"
              formControlName="stock_qty"
              min="0"
              step="1"
              (keydown)="blockKey($event, false)"
            />
            @if (form.controls.stock_qty.hasError('min')) {
              <mat-error>Must be 0 or greater.</mat-error>
            } @else if (form.controls.stock_qty.hasError('pattern')) {
              <mat-error>Must be a whole integer.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Price ($)</mat-label>
            <input
              matInput
              type="number"
              step="0.01"
              formControlName="price"
              min="0"
              (keydown)="blockKey($event, true)"
            />
            @if (form.controls.price.hasError('min')) {
              <mat-error>Must be 0 or greater.</mat-error>
            }
          </mat-form-field>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close [disabled]="saving()">
          Cancel
        </button>
        <button
          mat-flat-button
          color="primary"
          type="submit"
          [disabled]="saving()"
        >
          @if (saving()) {
            <mat-spinner diameter="18" />
          } @else {
            <span>Save Product</span>
          }
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .dialog-content {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      padding-top: 0.5rem !important;
      min-width: min(420px, 78vw);
    }

    .dialog-two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }

    @media (max-width: 520px) {
      .dialog-two-col {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class ProductFormDialog {
  readonly data = inject<Product | null>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ProductFormDialog>);
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly saving = signal(false);
  private readonly saveTrigger$ = new Subject<void>();

  readonly form = this.fb.nonNullable.group({
    name: [this.data?.name ?? '', [Validators.required]],
    sku: [
      { value: this.data?.sku ?? '', disabled: Boolean(this.data) },
      [Validators.required],
    ],
    stock_qty: [
      this.data?.stock_qty ?? 10,
      [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)],
    ],
    price: [this.data ? Number(this.data.price) : 10, [Validators.required, Validators.min(0)]],
  });

  constructor() {
    this.saveTrigger$
      .pipe(
        exhaustMap(() => {
          this.saving.set(true);
          const raw = this.form.getRawValue();
          const req$ = this.data
            ? this.productService.updateProduct(this.data.id, {
                name: raw.name,
                stock_qty: Number(raw.stock_qty),
                price: Number(raw.price),
              })
            : this.productService.createProduct({
                name: raw.name,
                sku: raw.sku,
                stock_qty: Number(raw.stock_qty),
                price: Number(raw.price),
              });

          return req$.pipe(
            catchError((err: unknown) => {
              this.toast.error(extractErrorMessage(err, 'Failed to save product.'));
              return EMPTY;
            }),
            finalize(() => this.saving.set(false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        this.toast.success(res.message);
        this.dialogRef.close(true);
      });
  }

  blockKey(event: KeyboardEvent, allowDecimal: boolean): void {
    blockInvalidNumberKey(event, allowDecimal);
  }

  save(): void {
    if (this.saving() || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saveTrigger$.next();
  }
}
