import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly snackBar = inject(MatSnackBar);

  success(text: string): void {
    this.open(text, 'snack-success', 3500);
  }

  error(text: string): void {
    this.open(text, 'snack-error', 5000);
  }

  info(text: string): void {
    this.open(text, 'snack-info', 3500);
  }

  private open(message: string, panelClass: string, duration: number): void {
    this.snackBar.open(message, 'Dismiss', {
      duration,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: [panelClass],
    });
  }
}
