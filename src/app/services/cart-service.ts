import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, forkJoin, of } from 'rxjs';
import { catchError, switchMap, map } from 'rxjs/operators';

import { AuthService } from '../core/auth/auth.service';

// ── Public interface (used by components) ──────────────────────────────────

export interface CartItem {
  id: number;           // cart-item ID from backend
  productId: number;
  name: string;         // productName
  brand: string;        // productBrand
  type: string;         // categoryName
  price: number;
  image: string;        // imageUrl
  quantity: number;
  stock: number;        // enriched from GET /api/products/{id}
  subtotal: number;
}

// ── Raw backend shapes ─────────────────────────────────────────────────────

interface CartItemApi {
  id: number;
  productId: number;
  productName: string;
  productBrand: string;
  imageUrl: string;
  price: number;
  quantity: number;
  subtotal: number;
}

interface CartApi {
  items: CartItemApi[];
  total: number;
  itemCount: number;
}

interface ProductStockApi {
  id: number;
  stock: number;
  categoryName: string;
}

// ── Service ────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly CART_URL = 'http://localhost:8080/api/cart';
  private readonly PRODUCTS_URL = 'http://localhost:8080/api/products';

  // BehaviorSubject keeps the cart reactive across the whole app
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>([]);
  readonly items$ = this.itemsSubject.asObservable();

  constructor() {
    // Reload cart when user logs in; clear it on logout
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.loadCart();
      } else {
        this.itemsSubject.next([]);
      }
    });
  }

  // ── Synchronous getters (convenient for templates) ─────────────────────────

  get items(): CartItem[] {
    return this.itemsSubject.getValue();
  }

  get subtotal(): number {
    return this.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  }

  get itemCount(): number {
    return this.items.reduce((sum, i) => sum + i.quantity, 0);
  }

  // ── API actions ────────────────────────────────────────────────────────────

  loadCart(): void {
    this.http.get<CartApi>(this.CART_URL).pipe(
      switchMap(cart => this.enrichWithStock(cart.items)),
      catchError(() => of([] as CartItem[])),
    ).subscribe({
      next: items => this.itemsSubject.next(items),
    });
  }

  addItem(productId: number, quantity: number): void {
    this.http.post<CartApi>(this.CART_URL, { productId, quantity }).pipe(
      switchMap(cart => this.enrichWithStock(cart.items)),
    ).subscribe({
      next: items => this.itemsSubject.next(items),
    });
  }

  updateQuantity(cartItemId: number, quantity: number): void {
    this.http.put<CartApi>(`${this.CART_URL}/${cartItemId}`, { quantity }).pipe(
      switchMap(cart => this.enrichWithStock(cart.items)),
    ).subscribe({
      next: items => this.itemsSubject.next(items),
    });
  }

  removeItem(cartItemId: number): void {
    this.http.delete<CartApi>(`${this.CART_URL}/${cartItemId}`).pipe(
      switchMap(cart => this.enrichWithStock(cart.items)),
    ).subscribe({
      next: items => this.itemsSubject.next(items),
    });
  }

  clearCart(): void {
    this.http.delete(this.CART_URL).subscribe({
      next: () => this.itemsSubject.next([]),
    });
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  /**
   * Enriches raw cart items with real stock + categoryName by firing
   * one GET /api/products/{id} per item in parallel via forkJoin.
   */
  private enrichWithStock(cartItems: CartItemApi[]) {
    if (cartItems.length === 0) return of([] as CartItem[]);

    const stockRequests = cartItems.map(item =>
      this.http.get<ProductStockApi>(`${this.PRODUCTS_URL}/${item.productId}`).pipe(
        catchError(() => of<ProductStockApi>({ id: item.productId, stock: 0, categoryName: '' })),
      )
    );

    return forkJoin(stockRequests).pipe(
      map(products =>
        cartItems.map((item, i): CartItem => ({
          id: item.id,
          productId: item.productId,
          name: item.productName,
          brand: item.productBrand,
          type: products[i].categoryName,
          price: item.price,
          image: item.imageUrl,
          quantity: item.quantity,
          stock: products[i].stock,
          subtotal: item.subtotal,
        }))
      ),
    );
  }
}