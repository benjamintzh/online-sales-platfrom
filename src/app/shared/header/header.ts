import { Component, OnInit, signal, PLATFORM_ID, Inject, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ProductService } from '../../services/product-service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './header.html',
  styleUrls: ['./header.css'],
})
export class Header implements OnInit {
  brands = signal<string[]>([]);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);

  private readonly productService = inject(ProductService);
  private isBrowser: boolean;

  constructor(
    public authService: AuthService,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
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
      },
      error: () => {
        this.error.set('Failed to load from Database. Please try again.');
        this.loading.set(false);
      },
    });
  }

  get isLoggedIn(): boolean {
    if (!this.isBrowser) return false;
    try {
      return this.authService.isLoggedIn();
    } catch (e) {
      console.error('Error checking login status:', e);
      return false;
    }
  }

  get isAdmin(): boolean {
    return this.isBrowser && this.authService.isAdmin();
  }

  logout(): void {
    if (!this.isBrowser) return;
    if (confirm('Are you sure you want to logout?')) {
      this.authService.logout();
    }
  }
}
