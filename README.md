# Logistics Web

Angular 22 frontend for managing warehouse products, shopping cart, and orders. Built with Angular Material, Angular CDK, Reactive Forms, Signals, and RxJS.

Backend API is in the sibling `logistics-api` repository.

## Structure

- `src/app/core/guards` - route guards for auth, `CREATE` access, and `ADMIN` routes
- `src/app/core/interceptors` - attaches JWT Bearer token and handles `401` session expiry
- `src/app/core/services` - API services (`auth`, `product`, `order`, `user`, `cart`, `toast`) with query caching
- `src/app/features/auth` - login and registration forms
- `src/app/features/dashboard` - inventory and recent order summary
- `src/app/features/products` - debounced real-time search, pagination, add to cart, and admin product dialog
- `src/app/features/cart` - cart quantity updates, totals, and order placement
- `src/app/features/orders` - order list with status and date range filters, line-item details, and cancellation
- `src/app/features/admin-users` - toggle `VIEW` / `CREATE` access for `USER` accounts
- `src/app/layout/shell` - responsive navigation drawer using `MatSidenav` and CDK `BreakpointObserver`

## Setup and Run

1. Start `logistics-api` first so the API is running on `http://localhost:4000` (configured in `src/app/core/config/api.config.ts`).

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the dev server (`http://localhost:4200`):
   ```bash
   npm start
   ```

4. Build and run unit tests:
   ```bash
   npm run build
   npm test -- --watch=false
   ```
