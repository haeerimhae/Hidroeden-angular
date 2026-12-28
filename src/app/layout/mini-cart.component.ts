import { LETTUCE_PHOTOS, photoUrl } from '../data/photos.data';
import { Component, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { soles } from '../core/catalog.service';
import { UiService } from '../core/ui.service';

/* carrito desplegable, guardado en el navegador aunque no haya cuenta uwu */
@Component({
  selector: 'app-mini-cart',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mini" id="mini-carrito" role="dialog" aria-label="Tu carrito">
      <header>
        <h2>Tu carrito <span>({{ cart.count() }})</span></h2>
        <button type="button" class="x" aria-label="Cerrar carrito" (click)="close()"><i class="fa-solid fa-xmark"></i></button>
      </header>

      @if (cart.items().length) {
        <ul>
          @for (item of cart.items(); track item.slug) {
            <li>
              <a class="pic" [routerLink]="['/productos', item.slug]" (click)="close()" [attr.aria-label]="item.product.name"><img [src]="thumb" alt="" loading="lazy"></a>
              <div class="info">
                <a [routerLink]="['/productos', item.slug]" (click)="close()">{{ item.product.name }}</a>
                <small>{{ money(item.product.price) }} la {{ item.product.unit }}</small>
                <div class="qty qty--sm">
                  <button type="button" aria-label="Quitar uno" (click)="cart.setQuantity(item.slug, item.quantity - 1)"><i class="fa-solid fa-minus"></i></button>
                  <output aria-live="polite">{{ item.quantity }}</output>
                  <button type="button" aria-label="Agregar uno" (click)="cart.setQuantity(item.slug, item.quantity + 1)"><i class="fa-solid fa-plus"></i></button>
                </div>
              </div>
              <div class="end">
                <b>{{ money(item.total) }}</b>
                <button type="button" class="del" [attr.aria-label]="'Quitar ' + item.product.name" (click)="cart.remove(item.slug)"><i class="fa-regular fa-trash-can"></i></button>
              </div>
            </li>
          }
        </ul>
        <footer>
          <div class="total"><span>Subtotal</span><b>{{ money(cart.subtotal()) }}</b></div>
          <p class="note">Pagas con Yape o Plin al finalizar tu pedido.</p>
          <a class="btn btn-primary btn-block" routerLink="/hacer-pedido" (click)="close()">Hacer pedido <i class="fa-solid fa-arrow-right"></i></a>
          <a class="btn btn-line btn-block" routerLink="/carrito" (click)="close()">Ver carrito</a>
        </footer>
      } @else {
        <div class="empty">
          <span class="ic"><i class="fa-solid fa-basket-shopping"></i></span>
          <p>Tu carrito está vacío.</p>
          <a class="btn btn-primary" routerLink="/productos" (click)="close()">Ver productos</a>
        </div>
      }
    </section>
  `,
  styles: [`
    .mini {
      position: absolute; top: calc(100% + 14px); right: 0; z-index: 60; width: min(380px, calc(100vw - 32px));
      max-height: min(620px, calc(100dvh - 120px)); display: flex; flex-direction: column;
      background: #fff; border: 1px solid var(--line); border-radius: var(--radius);
      box-shadow: var(--shadow-lg); animation: pop .22s var(--ease);
    }
    header { display: flex; align-items: center; justify-content: space-between; padding: 16px 16px 12px 22px; border-bottom: 1px solid var(--line); }
    h2 { font-size: 1.2rem; }
    h2 span { color: var(--muted); font-weight: 500; }
    .x { display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 50%; background: var(--rocio); color: var(--laguna); }
    ul { list-style: none; margin: 0; padding: 4px 18px; overflow-y: auto; }
    li { display: grid; grid-template-columns: 64px 1fr auto; gap: 12px; align-items: center; padding: 12px 0; }
    li + li { border-top: 1px dashed var(--line); }
    .pic { display: block; overflow: hidden; width: 64px; height: 64px; border-radius: 18px; background: var(--hoja-soft); }
    .pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .info { display: grid; gap: 2px; min-width: 0; }
    .info > a { font: 600 1rem var(--display); color: var(--laguna); text-decoration: none; }
    .info small { color: var(--muted); font-size: .82rem; }
    .qty--sm { width: max-content; margin-top: 6px; padding: 2px; }
    .qty--sm button { width: 32px; height: 32px; font-size: .75rem; }
    .qty--sm output { width: 30px; font-size: .95rem; }
    .end { display: grid; justify-items: end; gap: 6px; }
    .end b { font: 600 1rem var(--display); color: var(--laguna); font-variant-numeric: tabular-nums; }
    .del { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 50%; background: none; color: var(--danger); }
    .del:hover { background: #FBE9E7; }
    footer { display: grid; gap: 10px; padding: 16px 22px 20px; border-top: 1px solid var(--line); background: var(--rocio); border-radius: 0 0 var(--radius) var(--radius); }
    .total { display: flex; justify-content: space-between; align-items: baseline; font-weight: 700; }
    .total b { font: 600 1.5rem/1 var(--display); color: var(--laguna); }
    .note { font-size: .82rem; color: var(--muted); }
    .empty { display: grid; justify-items: center; gap: 12px; padding: 30px 22px; text-align: center; color: var(--muted); }
    .empty .ic { display: grid; place-items: center; width: 60px; height: 60px; border-radius: 50%; background: var(--rocio); color: var(--laguna); font-size: 1.4rem; }
    @keyframes pop { from { opacity: 0; transform: translateY(-6px) scale(.98); } }
    @media (max-width: 640px) { .mini { position: fixed; top: 92px; left: 16px; right: 16px; width: auto; } }
  `],
})
export class MiniCartComponent {
  /* foto referencial de lechuga para la miniatura */
  protected readonly thumb = photoUrl(LETTUCE_PHOTOS[0], 200);
  protected readonly cart = inject(CartService);
  private readonly ui = inject(UiService);
  protected readonly money = (value: number) => soles.format(value);

  protected close(): void {
    this.ui.cartOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.close();
  }
}
