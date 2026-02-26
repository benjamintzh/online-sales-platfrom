import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ProductApiResponse {
  id: number;
  name: string;
  brand: string;
  categoryName: string;
  categoryId: number;
  price: number;
  imageUrl: string;
  stock: number;
  description?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly BASE_URL = 'http://localhost:8080/api';

  /**
   * GET /api/products
   * Returns the full list of products.
   */
  getProducts(): Observable<ProductApiResponse[]> {
    return this.http.get<ProductApiResponse[]>(`${this.BASE_URL}/products`);
  }

  /**
   * GET /api/products/:id
   * Returns a single product by its ID.
   */
  getProductById(id: number): Observable<ProductApiResponse> {
    return this.http.get<ProductApiResponse>(`${this.BASE_URL}/products/${id}`);
  }

  /**
   * GET /api/products/brands
   * Returns a list of distinct brand names.
   */
  getBrands(): Observable<string[]> {
    return this.http.get<string[]>(`${this.BASE_URL}/products/brands`);
  }
}