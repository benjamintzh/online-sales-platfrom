import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, UpperCasePipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Header } from '../../shared/header/header';
import { Footer } from '../../shared/footer/footer';
import { ProductService, ProductApiResponse } from '../../services/product-service';
import { CartService } from '../../services/cart-service';



@Component({
  selector: 'app-view-product',
  standalone: true,
  imports: [CommonModule, RouterModule, CurrencyPipe, UpperCasePipe, Header, Footer],
  templateUrl: './view-product.html',
  styleUrl: './view-product.css',
})
export class ViewProduct implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly route = inject(ActivatedRoute);

  // ── State signals ──────────────────────────────────────────────────────────

  product = signal<ProductApiResponse | null>(null);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);
  qty = signal<number>(1);
  cartAdded = signal<boolean>(false);

  // ── Derived ────────────────────────────────────────────────────────────────

  /**
   * Stock level as a percentage (capped at 100) for the progress bar.
   * Assumes max stock of 100 for display purposes.
   */
  stockPercent = computed(() => {
    const p = this.product();
    if (!p) return 0;
    return Math.min(100, Math.round((p.stock / 100) * 100));
  });

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const id = Number(params['id']);
      if (!isNaN(id)) {
        this.loadProduct(id);
      } else {
        this.error.set('Invalid product ID.');
        this.loading.set(false);
      }
    });
  }

  // ── Data loading ───────────────────────────────────────────────────────────

  loadProduct(id?: number): void {
    const productId = id ?? Number(this.route.snapshot.params['id']);
    this.loading.set(true);
    this.error.set(null);
    this.qty.set(1);
    this.cartAdded.set(false);

    this.productService.getProductById(productId).subscribe({
      next: (product) => {
        this.product.set(product);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load product details. Please try again.');
        this.loading.set(false);
      },
    });
  }

  // ── Quantity ───────────────────────────────────────────────────────────────

  changeQty(delta: number): void {
    const p = this.product();
    if (!p) return;
    const next = this.qty() + delta;
    if (next >= 1 && next <= p.stock) {
      this.qty.set(next);
    }
  }

  // ── Cart ───────────────────────────────────────────────────────────────────

  addToCart(): void {
    const p = this.product();
    if (!p || p.stock === 0) return;

    this.cartService.addItem(p.id, this.qty());
    console.log('Add to cart:', { product: p, qty: this.qty() });

    this.cartAdded.set(true);
    setTimeout(() => this.cartAdded.set(false), 2500);
  }

  // ── Image fallback ─────────────────────────────────────────────────────────

  onImgError(event: Event): void {
    const p = this.product();
    (event.target as HTMLImageElement).src = p
      ? `https://placehold.co/600x440/1a365d/ffffff?text=${encodeURIComponent(p.name)}`
      : 'https://placehold.co/600x440/1a365d/ffffff?text=Product';
  }
}