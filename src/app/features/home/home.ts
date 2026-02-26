import { Component, OnInit, signal, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Carousel } from '../../shared/carousel/carousel';
import { Header } from '../../shared/header/header';
import { Footer } from '../../shared/footer/footer';
import { ProductService } from '../../services/product-service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [Carousel, CommonModule, Header, Footer],
  templateUrl: './home.html',
  styleUrls: ['./home.css'],
})
export class Home implements OnInit {
  private platformId = inject(PLATFORM_ID);
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);

  // ── State signals ──────────────────────────────────────────────────────────

  brands = signal<string[]>([]);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);
  visibleBrands = signal<string[]>([]);
  startIndex = 0;

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      brands: this.productService.getBrands(),
    }).subscribe({
      next: ({ brands }) => {
        this.brands.set(brands);
        this.loading.set(false);
        this.updateVisibleBrands();
      },
      error: () => {
        this.error.set('Failed to load from Database. Please try again.');
        this.loading.set(false);
      },
    });
  }

  updateVisibleBrands(): void {
    const total = this.brands().length;
    const all = this.brands();
    const visibleCount = (this.brands().length > 4 ? 3 : this.brands().length);

    const visible = Array.from(
      { length: visibleCount },
      (_, i) => all[(this.startIndex + i) % total]
    );
    this.visibleBrands.set(visible);
  }

  nextBrand(): void {
    const total = this.brands().length;
    this.startIndex = (this.startIndex + 1) % total;
    this.updateVisibleBrands();
  }

  prevBrand(): void {
    const total = this.brands().length;
    this.startIndex = (this.startIndex - 1 + total) % total;
    this.updateVisibleBrands();
  }

  goToBrand(brand: string): void {
    this.router.navigate(['/products', brand.toLowerCase()]);
  }

  onLogoError(event: Event, brand: string): void {
    (event.target as HTMLImageElement).src =
      `https://placehold.co/120x60/1a365d/ffffff?text=${encodeURIComponent(brand)}`;
  }
}