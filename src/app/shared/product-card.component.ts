import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { soles } from '../core/catalog.service';
import { Product } from '../core/models';
import { UiService } from '../core/ui.service';
import { LettuceComponent } from './lettuce.component';

/* tarjeta de producto: la lechuga tiembla al pasar el mouse uwu */
@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, LettuceComponent],
  template: `
    <article class="pcard">
      <a class="pic" [routerLink]="['/productos', product().slug]" [attr.aria-label]="'Ver ' + product().name">
        <span class="pic__glow" aria-hidden="true"></span>
        <app-lettuce [seed]="7" [label]="product().name" />
      </a>
      <div class="body">
        <h3><a [routerLink]="['/productos', product().slug]">{{ product().name }}</a></h3>
        <p class="price"><b>{{ money(product().price) }}</b> la {{ product().unit }}</p>
        <p class="short">{{ product().short }}</p>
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
      display: grid; grid-template-columns: 150px 1fr; gap: 22px; align-items: center; padding: 18px;
      background: #fff; border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow);
      transition: transform .3s var(--ease), box-shadow .3s;
    }
    .pcard:hover { transform: translateY(-2px); box-shadow: var(--shadow-lg); }
    .pic { position: relative; display: block; padding: 14px; border-radius: 60px 60px 22px 22px; background: linear-gradient(180deg, #EAF8DF, var(--hoja-soft)); }
    .pic__glow { position: absolute; inset: 10% 10% auto; height: 40%; border-radius: 50%; background: radial-gradient(#fff, transparent 70%); opacity: .7; }
    h3 { font-size: 1.35rem; }
    h3 a { color: inherit; text-decoration: none; }
    h3 a:hover { color: var(--agua-ink); }
    .price { margin-top: 4px; color: var(--muted); }
    .price b { font: 600 1.25rem var(--display); color: var(--laguna); }
    .short { margin-top: 6px; color: var(--muted); font-size: .95rem; }
    .buy { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
    .add { flex: 1; min-width: 140px; }
    .add.done { background: var(--hoja-ink); }
    @media (max-width: 520px) { .pcard { grid-template-columns: 1fr; } .pic { width: 180px; margin-inline: auto; } }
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
