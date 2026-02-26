import { Component, OnInit, OnDestroy, signal, computed, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Header } from '../../shared/header/header';
import { Footer } from '../../shared/footer/footer';
import { Subscription } from 'rxjs';

import { CartService, CartItem } from '../../services/cart-service';

@Component({
    selector: 'app-cart',
    standalone: true,
    imports: [CommonModule, RouterModule, CurrencyPipe, Header, Footer],
    templateUrl: './cart.html',
    styleUrl: './cart.css',
})
export class Cart implements OnInit, OnDestroy {
    private readonly cartService = inject(CartService);

    // ── State signals ──────────────────────────────────────────────────────────

    /** Mirrors CartService.items$ as a signal so the template uses signal syntax */
    items = signal<CartItem[]>([]);

    // ── Derived / computed ─────────────────────────────────────────────────────

    subtotal = computed(() =>
        this.items().reduce((sum, i) => sum + i.price * i.quantity, 0)
    );

    itemCount = computed(() =>
        this.items().reduce((sum, i) => sum + i.quantity, 0)
    );

    // ── Private ────────────────────────────────────────────────────────────────

    private sub!: Subscription;

    // ── Lifecycle ──────────────────────────────────────────────────────────────

    ngOnInit(): void {
        // Bridge the BehaviorSubject from CartService into a local signal
        this.sub = this.cartService.items$.subscribe(items => {
            this.items.set(items);
        });
    }

    ngOnDestroy(): void {
        this.sub.unsubscribe();
    }

    // ── Cart actions ───────────────────────────────────────────────────────────

    increment(item: CartItem): void {
        if (item.quantity < item.stock) {
            this.cartService.updateQuantity(item.id, item.quantity + 1);
        }
    }

    decrement(item: CartItem): void {
        if (item.quantity > 1) {
            this.cartService.updateQuantity(item.id, item.quantity - 1);
        }
    }

    removeItem(cartItemId: number): void {
        this.cartService.removeItem(cartItemId);
    }

    clearCart(): void {
        this.cartService.clearCart();
    }

    // ── Image fallback ─────────────────────────────────────────────────────────

    onImgError(event: Event, name: string): void {
        (event.target as HTMLImageElement).src =
            `https://placehold.co/90x90/1a365d/ffffff?text=${encodeURIComponent(name)}`;
    }
}