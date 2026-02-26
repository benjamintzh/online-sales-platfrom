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
      case 'price-asc': return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc': return [...list].sort((a, b) => b.price - a.price);
      case 'name-asc': return [...list].sort((a, b) => a.name.localeCompare(b.name));
      default: return list;
    }
  });

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  ngOnInit(): void {
    // ✅ Subscribe to paramMap so it fires on EVERY brand param change,
    //    not just on first load — this fixes /products/asus → /products/dell
    this.route.paramMap.subscribe((params) => {
      const paramBrand = params.get('brand');

      // If products are already loaded, just update the brand filter
      if (this.products().length > 0) {
        this.applyBrandParam(paramBrand);
      } else {
        // First load — fetch everything then apply brand filter
        this.loadData(paramBrand);
      }
    });
  }

  loadData(paramBrand: string | null = null): void {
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

        this.applyBrandParam(paramBrand);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load products. Please try again.');
        this.loading.set(false);
      },
    });
  }

  private applyBrandParam(paramBrand: string | null): void {
    this.selectedCategories.set([]);

    if (paramBrand) {
      const matched = this.brands().find(
        (b) => b.toLowerCase() === paramBrand.toLowerCase()
      );
      this.selectedBrands.set(matched ? [matched] : []);
    } else {
      this.selectedBrands.set([]);
    }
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
  onSortChange(): void {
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