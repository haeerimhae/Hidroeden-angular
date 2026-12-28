import { LETTUCE_PHOTOS, photoUrl } from '../../data/photos.data';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { soles } from '../../core/catalog.service';
import { LettuceComponent } from '../../shared/lettuce.component';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [RouterLink, LettuceComponent],
  template: `
    <section class="page-head wrap">
      <a class="back" routerLink="/productos"><i class="fa-solid fa-arrow-left"></i> Seguir comprando</a>
      <h1>Mi <em class="accent">carrito</em></h1>
    </section>

    <section class="wrap layout">
      @if (cart.items().length) {
        <ul class="items">
          @for (item of cart.items(); track item.slug) {
            <li class="item">
              <a class="pic" [routerLink]="['/productos', item.slug]" [attr.aria-label]="item.product.name"><img [src]="thumb" alt="" loading="lazy"></a>
              <div class="meta">
                <h2><a [routerLink]="['/productos', item.slug]">{{ item.product.name }}</a></h2>
                <p>{{ money(item.product.price) }} la {{ item.product.unit }}</p>
              </div>
              <div class="qty" role="group" [attr.aria-label]="'Cantidad de ' + item.product.name">
                <button type="button" aria-label="Quitar uno" (click)="cart.setQuantity(item.slug, item.quantity - 1)"><i class="fa-solid fa-minus"></i></button>
                <output aria-live="polite">{{ item.quantity }}</output>
                <button type="button" aria-label="Agregar uno" (click)="cart.setQuantity(item.slug, item.quantity + 1)"><i class="fa-solid fa-plus"></i></button>
              </div>
              <b class="total">{{ money(item.total) }}</b>
              <button type="button" class="del" [attr.aria-label]="'Quitar ' + item.product.name" (click)="cart.remove(item.slug)"><i class="fa-regular fa-trash-can"></i></button>
            </li>
          }
        </ul>
        <aside class="summary card">
          <h2>Resumen</h2>
          <div class="row"><span>Productos ({{ cart.count() }})</span><b>{{ money(cart.subtotal()) }}</b></div>
          <div class="row"><span>Envío</span><span>Se coordina por WhatsApp</span></div>
          <div class="row row--total"><span>Subtotal</span><b>{{ money(cart.subtotal()) }}</b></div>
          <a class="btn btn-primary btn-block" routerLink="/hacer-pedido">Finalizar compra <i class="fa-solid fa-arrow-right"></i></a>
          <p class="note"><i class="fa-solid fa-mobile-screen"></i> Pagas con Yape o Plin al finalizar tu compra.</p>
        </aside>
      } @else {
        <div class="empty card">
          <div class="empty__pic"><app-lettuce [seed]="19" /></div>
          <h2>Tu carrito está vacío</h2>
          <p>Agrega lechugas frescas y arma tu pedido en un minuto.</p>
          <a class="btn btn-primary" routerLink="/productos">Ver productos</a>
        </div>
      }
    </section>
  `,
  styles: [`
    .back { display: inline-flex; gap: 8px; align-items: center; margin-bottom: 12px; font-weight: 700; text-decoration: none; }
    .layout { display: grid; grid-template-columns: 1fr 360px; gap: 28px; align-items: start; padding-block: 16px 96px; }
    .items { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
    .item { display: grid; grid-template-columns: 84px 1fr auto auto auto; gap: 18px; align-items: center; padding: 16px; background: #fff; border: 1px solid var(--line); border-radius: var(--radius); }
    .pic { display: block; overflow: hidden; aspect-ratio: 1; border-radius: 22px; background: var(--hoja-soft); }
    .pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .meta h2 { font-size: 1.2rem; }
    .meta a { color: inherit; text-decoration: none; }
    .meta p { color: var(--muted); }
    .total { min-width: 80px; text-align: right; font: 600 1.15rem var(--display); color: var(--laguna); font-variant-numeric: tabular-nums; }
    .del { display: grid; place-items: center; width: 42px; height: 42px; border: 0; border-radius: 50%; background: none; color: var(--danger); }
    .del:hover { background: #FBE9E7; }
    .summary { position: sticky; top: 110px; display: grid; gap: 14px; padding: 24px; }
    .summary h2 { font-size: 1.4rem; }
    .row { display: flex; justify-content: space-between; gap: 12px; color: var(--muted); }
    .row b { color: var(--ink); }
    .row--total { padding-top: 14px; border-top: 1px dashed var(--line); font-weight: 700; color: var(--ink); }
    .row--total b { font: 600 1.6rem var(--display); color: var(--laguna); }
    .note { display: flex; gap: 8px; font-size: .85rem; color: var(--muted); }
    .note i { margin-top: 4px; color: var(--agua); }
    .empty { grid-column: 1 / -1; display: grid; justify-items: center; gap: 10px; padding: 48px 24px; text-align: center; }
    .empty__pic { width: 140px; }
    .empty p { color: var(--muted); margin-bottom: 8px; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .summary { position: static; } }
    @media (max-width: 600px) {
      .item { grid-template-columns: 72px 1fr auto; row-gap: 12px; }
      .qty { grid-column: 2; }
      .total { grid-column: 3; grid-row: 1; }
      .del { grid-column: 3; grid-row: 2; justify-self: end; }
    }
  `],
})
export class CartComponent {
  /* foto referencial de lechuga para la miniatura */
  protected readonly thumb = photoUrl(LETTUCE_PHOTOS[0], 200);
  protected readonly cart = inject(CartService);
  protected readonly money = (value: number) => soles.format(value);
}
