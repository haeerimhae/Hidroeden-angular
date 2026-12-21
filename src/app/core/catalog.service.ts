import { Injectable, signal } from '@angular/core';
import { PRODUCTS } from '../data/products.data';
import { Product } from './models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  readonly products = signal<Product[]>(PRODUCTS);

  bySlug(slug: string): Product | undefined {
    return this.products().find((product) => product.slug === slug);
  }
}

export const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 });
