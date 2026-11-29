import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_BASE_URL } from '../../core/config/api.config';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { Cart } from './cart';

describe('Cart', () => {
  let component: Cart;
  let fixture: ComponentFixture<Cart>;
  let httpMock: HttpTestingController;
  let cartService: CartService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cart],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            user: () => ({
              id: 1,
              email: 'user@logistics.com',
              role: 'USER',
              access: 'CREATE',
              created_at: new Date().toISOString(),
            }),
            canCreateOrder: () => true,
            isAdmin: () => false,
            isAuthenticated: () => true,
            token: () => 'test-token',
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Cart);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    cartService = TestBed.inject(CartService);
    const router = TestBed.inject(Router);
    router.navigateByUrl = async () => true;
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('ignores rapid double-click on placeOrder via exhaustMap', () => {
    cartService.addProduct(
      {
        id: 1,
        name: 'Pallet Box',
        sku: 'SKU001',
        stock_qty: 10,
        price: 15,
        created_at: new Date().toISOString(),
      },
      2
    );

    component.placeOrder();
    component.placeOrder(); // second rapid click while first is in flight

    const reqs = httpMock.match(`${API_BASE_URL}/orders`);
    expect(reqs.length).toBe(1);

    reqs[0].flush({
      success: true,
      message: 'Order placed',
      data: {
        id: 1,
        user_id: 1,
        order_number: 'ORD-TEST-01',
        status: 'PENDING',
        total_amount: 30,
        created_at: new Date().toISOString(),
        item_count: 2,
        distinct_items_count: 1,
        items: [],
      },
    });

    expect(component.submitting()).toBe(false);
    expect(cartService.itemCount()).toBe(0);
  });
});
