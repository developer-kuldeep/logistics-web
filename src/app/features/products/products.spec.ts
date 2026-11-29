import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { AuthService } from '../../core/services/auth.service';
import { Products } from './products';

describe('Products', () => {
  let component: Products;
  let fixture: ComponentFixture<Products>;
  let httpMock: HttpTestingController;
  const canCreate = signal(true);

  beforeEach(async () => {
    canCreate.set(true);
    await TestBed.configureTestingModule({
      imports: [Products],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            user: () => ({
              id: 2,
              email: 'user@logistics.com',
              role: 'USER',
              access: canCreate() ? 'CREATE' : 'VIEW',
              created_at: new Date().toISOString(),
            }),
            canCreateOrder: canCreate,
            isAdmin: () => false,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Products);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads products and renders responsive product cards/table rows', () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=8`);
    req.flush({
      success: true,
      data: [
        { id: 1, name: 'Wooden Pallet', sku: 'SKU002', stock_qty: 45, price: 28, created_at: '' },
      ],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('SKU002');
    expect(el.textContent).toContain('Add to Cart');
  });

  it('hides Add to Cart and shows read-only notice for VIEW access users', () => {
    canCreate.set(false);
    fixture.detectChanges();
    const req = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=8`);
    req.flush({
      success: true,
      data: [
        { id: 1, name: 'Wooden Pallet', sku: 'SKU002', stock_qty: 45, price: 28, created_at: '' },
      ],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('VIEW');
    expect(el.textContent).not.toContain('Add to Cart');
  });

  it('triggers debounced real-time search without needing a search button', async () => {
    fixture.detectChanges();
    const initialReq = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=8`);
    initialReq.flush({
      success: true,
      data: [],
      pagination: { page: 1, limit: 8, total: 0, totalPages: 1 },
    });

    component.searchControl.setValue('SKU002');
    await new Promise((resolve) => setTimeout(resolve, 320));

    const searchReq = httpMock.expectOne(
      `${API_BASE_URL}/products?search=SKU002&page=1&limit=8`
    );
    searchReq.flush({
      success: true,
      data: [
        { id: 2, name: 'Wooden Pallet', sku: 'SKU002', stock_qty: 45, price: 28, created_at: '' },
      ],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });

    expect(component.products().length).toBe(1);
    expect(component.products()[0].sku).toBe('SKU002');
  });

  it('clamps negative or out-of-range quantity input and syncs the DOM value', () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=8`);
    req.flush({
      success: true,
      data: [
        { id: 1, name: 'Wooden Pallet', sku: 'SKU002', stock_qty: 10, price: 28, created_at: '' },
      ],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });
    fixture.detectChanges();

    const input = document.createElement('input');
    input.value = '-22';
    component.onQtyChange(1, { target: input } as unknown as Event, 10);
    expect(input.value).toBe('1');
    expect(component.getSelectedQty(1)).toBe(1);

    input.value = '999';
    component.onQtyChange(1, { target: input } as unknown as Event, 10);
    expect(input.value).toBe('10');
    expect(component.getSelectedQty(1)).toBe(10);
  });
});
