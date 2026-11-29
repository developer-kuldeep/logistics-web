import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const token = auth.token();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        const isAuthEndpoint =
          req.url.includes('/auth/login') || req.url.includes('/auth/register');
        if (!isAuthEndpoint && auth.isAuthenticated()) {
          toast.error('Your session expired. Please sign in again.');
          auth.logout(true);
        }
      }
      return throwError(() => err);
    })
  );
};
