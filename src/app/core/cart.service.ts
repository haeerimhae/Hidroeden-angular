import { Injectable, computed, inject, signal } from '@angular/core';
import { CatalogService } from './catalog.service';
import { CartItem, CartLine } from './models';
import { readStore, writeStore } from './storage';

/* carrito guardado en el navegador, aunque no haya cuenta (◕‿◕) */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly catalog = inject(CatalogService);
  private readonly lines = signal<CartLine[]>(readStore<CartLine[]>('he.cart', []));

  readonly items = computed<CartItem[]>(() =>
    this.lines().flatMap((line) => {
      const product = this.catalog.bySlug(line.slug);
      return product ? [{ ...line, product, total: product.price * line.quantity }] : [];
    }));

  readonly count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  readonly subtotal = computed(() => this.items().reduce((sum, item) => sum + item.total, 0));

  quantityOf(slug: string): number {
    return this.lines().find((line) => line.slug === slug)?.quantity ?? 0;
  }

  add(slug: string, quantity = 1): void {
    this.update((lines) => {
      const found = lines.find((line) => line.slug === slug);
      return found
        ? lines.map((line) => (line === found ? { ...line, quantity: Math.min(99, line.quantity + quantity) } : line))
        : [...lines, { slug, quantity: Math.min(99, quantity) }];
    });
  }

  setQuantity(slug: string, quantity: number): void {
    if (quantity < 1) return this.remove(slug);
    this.update((lines) => lines.map((line) => (line.slug === slug ? { ...line, quantity: Math.min(99, quantity) } : line)));
  }

  remove(slug: string): void {
    this.update((lines) => lines.filter((line) => line.slug !== slug));
  }

  clear(): void {
    this.update(() => []);
  }

  private update(change: (lines: CartLine[]) => CartLine[]): void {
    this.lines.update(change);
    writeStore('he.cart', this.lines());
  }
}
