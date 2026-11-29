import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { AuthService } from '../../core/services/auth.service';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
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
              access: 'CREATE',
              created_at: new Date().toISOString(),
            }),
            canCreateOrder: () => true,
            isAdmin: () => false,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads combined products and orders via forkJoin and computes low stock', () => {
    fixture.detectChanges();

    const prodReq = httpMock.expectOne(`${API_BASE_URL}/products?page=1&limit=50`);
    const ordReq = httpMock.expectOne(`${API_BASE_URL}/orders?page=1&limit=5`);

    prodReq.flush({
      success: true,
      data: [
        { id: 1, name: 'Pallet Jack', sku: 'SKU005', stock_qty: 8, price: 349, created_at: '' },
        { id: 2, name: 'Boxes', sku: 'SKU001', stock_qty: 120, price: 4.5, created_at: '' },
      ],
      pagination: { page: 1, limit: 50, total: 2, totalPages: 1 },
    });

    ordReq.flush({
      success: true,
      data: [
        {
          id: 10,
          user_id: 2,
          order_number: 'ORD-001',
          status: 'PENDING',
          total_amount: 50,
          created_at: new Date().toISOString(),
          item_count: 2,
          distinct_items_count: 1,
          items: [],
        },
      ],
      pagination: { page: 1, limit: 5, total: 1, totalPages: 1 },
    });

    expect(component.totalProducts()).toBe(2);
    expect(component.totalOrders()).toBe(1);
    expect(component.lowStockProducts().length).toBe(1);
    expect(component.lowStockProducts()[0].sku).toBe('SKU005');
  });
});
