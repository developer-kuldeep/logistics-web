import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  const logoutSpy = vi.fn();
  const errorToastSpy = vi.fn();

  beforeEach(() => {
    logoutSpy.mockReset();
    errorToastSpy.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            token: () => 'jwt-sample-token',
            isAuthenticated: () => true,
            logout: logoutSpy,
          },
        },
        {
          provide: ToastService,
          useValue: { error: errorToastSpy },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('attaches Bearer token header to outgoing requests', () => {
    http.get('/api/products').subscribe();

    const req = httpMock.expectOne('/api/products');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-sample-token');
    req.flush({ data: [] });
  });

  it('logs out and notifies on 401 from protected endpoints', () => {
    http.get('/api/orders').subscribe({ error: () => {} });

    const req = httpMock.expectOne('/api/orders');
    req.flush({ message: 'Expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorToastSpy).toHaveBeenCalledTimes(1);
    expect(logoutSpy).toHaveBeenCalledWith(true);
  });
});
