import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { soles } from '../core/catalog.service';
import { Product } from '../core/models';
import { UiService } from '../core/ui.service';
import { PhotoCarouselComponent } from './photo-carousel.component';

/* tarjeta de producto con carrusel de fotos de lechuga uwu */
@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, PhotoCarouselComponent],
  template: `
    <article class="pcard">
      <app-photo-carousel class="pic" [label]="'Fotos de ' + product().name" [width]="800" />
      <div class="body">
        <h3><a [routerLink]="['/productos', product().slug]">{{ product().name }}</a></h3>
        <p class="price"><b>{{ money(product().price) }}</b> la {{ product().unit }}</p>
        <p class="short">{{ product().short }}</p>
        <a class="more" [routerLink]="['/productos', product().slug]">Ver detalle <i class="fa-solid fa-arrow-right"></i></a>
        <div class="buy">
          <div class="qty" role="group" [attr.aria-label]="'Cantidad de ' + product().name">
            <button type="button" aria-label="Quitar uno" (click)="qty.set(Math.max(1, qty() - 1))"><i class="fa-solid fa-minus"></i></button>
            <output aria-live="polite">{{ qty() }}</output>
            <button type="button" aria-label="Agregar uno" (click)="qty.set(Math.min(99, qty() + 1))"><i class="fa-solid fa-plus"></i></button>
          </div>
          <button type="button" class="btn btn-primary add" [class.done]="added()" (click)="add()">
            @if (added()) { <i class="fa-solid fa-check"></i> Agregado } @else { <i class="fa-solid fa-basket-shopping"></i> Agregar }
          </button>
        </div>
      </div>
    </article>
  `,
  styles: [`
    .pcard {
      display: grid; gap: 18px; padding: 14px 14px 20px;
      background: #fff; border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow);
      transition: transform .3s var(--ease), box-shadow .3s;
    }
    .pcard:hover { transform: translateY(-2px); box-shadow: var(--shadow-lg); }
    .pic { display: block; aspect-ratio: 4 / 3; border-radius: 18px; overflow: hidden; }
    .body { padding-inline: 6px; }
    h3 { font-size: 1.35rem; }
    h3 a { display: inline-block; padding-block: 8px; margin-block: -8px; color: inherit; text-decoration: none; }
    h3 a:hover { color: var(--agua-ink); }
    .price { margin-top: 4px; color: var(--muted); }
    .price b { font: 600 1.25rem var(--display); color: var(--laguna); }
    .short { margin-top: 6px; color: var(--muted); font-size: .95rem; }
    .more { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; margin-top: 2px; font-weight: 700; color: var(--agua-ink); text-decoration: none; }
    .more i { transition: transform .2s var(--ease); }
    .more:hover i { transform: translateX(3px); }
    .buy { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
    .add { flex: 1; min-width: 140px; }
    .add.done { background: var(--hoja-ink); }
  `],
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  private readonly cart = inject(CartService);
  private readonly ui = inject(UiService);
  protected readonly qty = signal(1);
  protected readonly added = signal(false);
  protected readonly Math = Math;
  protected readonly money = (value: number) => soles.format(value);
  private timer?: ReturnType<typeof setTimeout>;

  protected add(): void {
    this.cart.add(this.product().slug, this.qty());
    this.added.set(true);
    this.ui.cartOpen.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.added.set(false), 1800);
  }
}
