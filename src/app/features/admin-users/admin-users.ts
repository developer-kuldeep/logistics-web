import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { EMPTY, Subject, catchError, exhaustMap, finalize } from 'rxjs';
import { User, UserAccess } from '../../core/models/types';
import { ToastService } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';
import { extractErrorMessage } from '../../core/utils/http-error.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, MatCardModule, MatButtonModule, MatProgressSpinnerModule],
  selector: 'app-admin-users',
  styleUrl: './admin-users.scss',
  templateUrl: './admin-users.html',
})
export class AdminUsers implements OnInit {
  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly users = signal<User[]>([]);
  readonly loading = signal(true);
  readonly updatingId = signal<number | null>(null);

  private readonly toggleTrigger$ = new Subject<User>();

  ngOnInit(): void {
    this.toggleTrigger$
      .pipe(
        exhaustMap((user) => {
          const nextAccess: UserAccess = user.access === 'CREATE' ? 'VIEW' : 'CREATE';
          this.updatingId.set(user.id);
          return this.userService.updateUserAccess(user.id, nextAccess).pipe(
            catchError((err: unknown) => {
              this.toast.error(extractErrorMessage(err, 'Failed to update access.'));
              return EMPTY;
            }),
            finalize(() => this.updatingId.set(null))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        this.users.update((list) =>
          list.map((u) => (u.id === res.data.id ? res.data : u))
        );
        this.toast.success(`Updated ${res.data.email} access to ${res.data.access}.`);
      });

    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.userService
      .listUsers()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (res) => this.users.set(res.data),
        error: () => this.toast.error('Failed to load users.'),
      });
  }

  toggleAccess(user: User): void {
    if (user.role !== 'USER' || this.updatingId() !== null) return;
    this.toggleTrigger$.next(user);
  }
}
