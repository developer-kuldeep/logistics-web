import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { OrderStatus } from '../../../core/models/types';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-order-status-badge',
  template: `
    <span
      class="badge"
      [class.badge-pending]="status() === 'PENDING'"
      [class.badge-confirmed]="status() === 'CONFIRMED'"
      [class.badge-cancelled]="status() === 'CANCELLED'"
    >
      {{ status() }}
    </span>
  `,
})
export class OrderStatusBadge {
  readonly status = input.required<OrderStatus>();
}
