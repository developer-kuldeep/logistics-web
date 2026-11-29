import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatBadgeModule,
  ],
  selector: 'app-shell',
  styleUrl: './shell.scss',
  templateUrl: './shell.html',
})
export class Shell implements OnInit {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly breakpointObserver = inject(BreakpointObserver);

  private readonly handsetQuery = toSignal(
    this.breakpointObserver
      .observe('(max-width: 860px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false }
  );

  readonly isMobile = computed(() => this.handsetQuery());

  ngOnInit(): void {
    this.auth.refreshProfile().subscribe({ error: () => {} });
  }

  closeOnMobile(drawer: MatSidenav): void {
    if (this.isMobile()) {
      drawer.close();
    }
  }

  logout(): void {
    this.auth.logout(true);
  }
}
