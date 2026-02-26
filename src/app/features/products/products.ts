import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Header } from '../../shared/header/header';
import { Footer } from '../../shared/footer/footer';

import { ProductService, ProductApiResponse } from '../../services/product-service';
import { CartService } from '../../services/cart-service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, CurrencyPipe, SlicePipe, Header, Footer],
  templateUrl: './products.html',
  styleUrl: './products.css',
})
export class Products implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly route = inject(ActivatedRoute);

  // ── State signals ──────────────────────────────────────────────────────────

  products = signal<ProductApiResponse[]>([]);
  brands = signal<string[]>([]);
  categories = signal<string[]>([]);
  selectedBrands = signal<string[]>([]);
  selectedCategories = signal<string[]>([]);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);
  quantities = signal<Record<number, number>>({});
  cartAdded = signal<Record<number, boolean>>({});
  sortOption = 'default';

  // ── Derived / computed ─────────────────────────────────────────────────────

  filteredProducts = computed(() => {
    let list = this.products();
    const sb = this.selectedBrands();
    const sc = this.selectedCategories();

    if (sb.length) list = list.filter((p) => sb.includes(p.brand));
    if (sc.length) list = list.filter((p) => sc.includes(p.categoryName));

    switch (this.sortOption) {
      case 'price-asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'name-asc':
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      default:
        return list;
    }
  });

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      products: this.productService.getProducts(),
      brands: this.productService.getBrands(),
    }).subscribe({
      next: ({ products, brands }) => {
        this.products.set(products);
        this.brands.set(brands);

        const cats = [...new Set(products.map((p) => p.categoryName))];
        this.categories.set(cats);

        // Apply brand filter AFTER brands are loaded, with case-insensitive match
        const paramBrand = this.route.snapshot.params['brand'];
        if (paramBrand) {
          const matched = brands.find(
            (b) => b.toLowerCase() === paramBrand.toLowerCase()
          );
          if (matched) {
            this.selectedBrands.set([matched]);
          }
        }

        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load products. Please try again.');
        this.loading.set(false);
      },
    });
  }

  // ── Filter helpers ─────────────────────────────────────────────────────────

  toggleBrand(brand: string): void {
    const current = this.selectedBrands();
    this.selectedBrands.set(
      current.includes(brand)
        ? current.filter((b) => b !== brand)
        : [...current, brand]
    );
  }

  toggleCategory(cat: string): void {
    const current = this.selectedCategories();
    this.selectedCategories.set(
      current.includes(cat)
        ? current.filter((c) => c !== cat)
        : [...current, cat]
    );
  }

  resetFilters(): void {
    this.selectedBrands.set([]);
    this.selectedCategories.set([]);
  }

  // ── Sort ───────────────────────────────────────────────────────────────────

  /** Called by (ngModelChange) on the sort <select>; re-evaluates filteredProducts(). */
  onSortChange(): void {
    // Force computed signal to re-evaluate by refreshing the products signal
    this.products.set([...this.products()]);
  }

  // ── Quantity helpers ───────────────────────────────────────────────────────

  getQty(id: number): number {
    return this.quantities()[id] ?? 1;
  }

  changeQty(id: number, delta: number): void {
    const current = this.quantities();
    const next = Math.max(1, (current[id] ?? 1) + delta);
    this.quantities.set({ ...current, [id]: next });
  }

  // ── Cart ───────────────────────────────────────────────────────────────────

  addToCart(product: ProductApiResponse): void {
    const qty = this.getQty(product.id);
    // TODO: wire up to a CartService
    this.cartService.addItem(product.id, qty);
    console.log('Add to cart:', { product, qty });

    this.cartAdded.set({ ...this.cartAdded(), [product.id]: true });
    setTimeout(() => {
      this.cartAdded.set({ ...this.cartAdded(), [product.id]: false });
    }, 2000);
  }

  // ── Image fallback ─────────────────────────────────────────────────────────

  onImgError(event: Event, name: string): void {
    (event.target as HTMLImageElement).src =
      `https://placehold.co/300x200/1a365d/ffffff?text=${encodeURIComponent(name)}`;
  }
}