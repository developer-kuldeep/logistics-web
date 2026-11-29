import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { AuthService } from '../../core/services/auth.service';
import { Orders } from './orders';

describe('Orders', () => {
  let component: Orders;
  let fixture: ComponentFixture<Orders>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Orders],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNativeDateAdapter(),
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

    fixture = TestBed.createComponent(Orders);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads orders, filters by status & date, prevents double cancel, and resets filters', () => {
    fixture.detectChanges();
    const initialReq = httpMock.expectOne(`${API_BASE_URL}/orders?page=1&limit=8`);
    const sampleOrder = {
      id: 7,
      user_id: 2,
      order_number: 'ORD-20261129-ABC123',
      status: 'PENDING' as const,
      total_amount: 56,
      created_at: new Date().toISOString(),
      item_count: 2,
      distinct_items_count: 1,
      items: [],
    };
    initialReq.flush({
      success: true,
      data: [sampleOrder],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'ORD-20261129-ABC123'
    );

    component.filterForm.controls.status.setValue('PENDING');
    const filteredReq = httpMock.expectOne(
      `${API_BASE_URL}/orders?status=PENDING&page=1&limit=8`
    );
    filteredReq.flush({
      success: true,
      data: [sampleOrder],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });

    // Double-click cancel must trigger only one POST /orders/:id/cancel.
    component.cancelOrder(sampleOrder);
    component.cancelOrder(sampleOrder);
    const cancelReqs = httpMock.match(`${API_BASE_URL}/orders/7/cancel`);
    expect(cancelReqs.length).toBe(1);
    cancelReqs[0].flush({
      success: true,
      message: 'Cancelled',
      data: { ...sampleOrder, status: 'CANCELLED' },
    });

    const reloadReq = httpMock.expectOne(
      `${API_BASE_URL}/orders?status=PENDING&page=1&limit=8`
    );
    reloadReq.flush({
      success: true,
      data: [{ ...sampleOrder, status: 'CANCELLED' }],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });

    component.filterForm.controls.from.setValue(new Date(2026, 10, 29));
    const dateReq = httpMock.expectOne(
      `${API_BASE_URL}/orders?status=PENDING&from=2026-11-29&page=1&limit=8`
    );
    dateReq.flush({
      success: true,
      data: [],
      pagination: { page: 1, limit: 8, total: 0, totalPages: 1 },
    });

    component.resetFilters();
    expect(component.filterForm.getRawValue()).toEqual({
      status: '',
      from: null,
      to: null,
      mineOnly: false,
    });
    const resetReq = httpMock.expectOne(`${API_BASE_URL}/orders?page=1&limit=8`);
    resetReq.flush({
      success: true,
      data: [{ ...sampleOrder, status: 'CANCELLED' }],
      pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });
  });
});
