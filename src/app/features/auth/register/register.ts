import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, exhaustMap, finalize } from 'rxjs';
import { UserAccess, UserRole } from '../../../core/models/types';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { extractErrorMessage } from '../../../core/utils/http-error.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  selector: 'app-register',
  styleUrl: './register.scss',
  templateUrl: './register.html',
})
export class Register implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['USER' as UserRole, [Validators.required]],
    access: ['CREATE' as UserAccess, [Validators.required]],
  });

  private readonly submit$ = new Subject<{
    email: string;
    password: string;
    role: UserRole;
    access?: UserAccess;
  }>();

  ngOnInit(): void {
    this.submit$
      .pipe(
        exhaustMap((payload) => {
          this.loading.set(true);
          this.errorMessage.set(null);
          return this.auth.register(payload).pipe(
            catchError((err: unknown) => {
              this.errorMessage.set(extractErrorMessage(err, 'Registration failed.'));
              return EMPTY;
            }),
            finalize(() => this.loading.set(false))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.toast.success('Account created successfully.');
        this.router.navigate(['/dashboard']);
      });
  }

  submit(): void {
    if (this.loading() || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password, role, access } = this.form.getRawValue();
    this.submit$.next({
      email,
      password,
      role,
      ...(role === 'USER' ? { access } : {}),
    });
  }
}
