import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CatalogService, soles } from '../../core/catalog.service';
import { UiService } from '../../core/ui.service';
import { LettuceComponent } from '../../shared/lettuce.component';
import { TurbineComponent } from '../../shared/turbine.component';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [RouterLink, LettuceComponent, TurbineComponent],
  template: `
    @if (product(); as p) {
      <nav class="wrap crumbs" aria-label="Ruta">
        <a routerLink="/">Inicio</a> <i class="fa-solid fa-chevron-right"></i>
        <a routerLink="/productos">Productos</a> <i class="fa-solid fa-chevron-right"></i>
        <span aria-current="page">{{ p.name }}</span>
      </nav>

      <section class="wrap detail">
        <div class="art">
          <app-turbine class="turb" [speed]="9" />
          <div class="orb"><div class="orb__in"><app-lettuce [seed]="7" [label]="p.name" /></div></div>
          <p class="hint"><i class="fa-regular fa-hand-pointer"></i> Pasa el mouse o toca la lechuga</p>
        </div>

        <div class="info">
          <p class="eyebrow">Hidropónica · Satipo</p>
          <h1>{{ p.name }}</h1>
          <p class="price"><b>{{ money(p.price) }}</b> por {{ p.unit }}</p>
          <p class="desc">{{ p.description }}</p>

          <ul class="checks">
            @for (item of p.highlights; track item) { <li><i class="fa-solid fa-circle-check"></i> {{ item }}</li> }
          </ul>

          <div class="buy">
            <div class="qty" role="group" aria-label="Cantidad">
              <button type="button" aria-label="Quitar uno" (click)="qty.set(Math.max(1, qty() - 1))"><i class="fa-solid fa-minus"></i></button>
              <output aria-live="polite">{{ qty() }}</output>
              <button type="button" aria-label="Agregar uno" (click)="qty.set(Math.min(99, qty() + 1))"><i class="fa-solid fa-plus"></i></button>
            </div>
            <p class="line">Total: <b>{{ money(p.price * qty()) }}</b></p>
          </div>
          <div class="actions">
            <button type="button" class="btn btn-primary" (click)="add()"><i class="fa-solid fa-basket-shopping"></i> Agregar al carrito</button>
            <button type="button" class="btn btn-line" (click)="buyNow()">Pedir ahora</button>
          </div>

          <div class="notes">
            <details open>
              <summary>Entrega y pago <i class="fa-solid fa-chevron-down"></i></summary>
              <p>Pagas con Yape o Plin al finalizar tu compra y nos envías la constancia por WhatsApp. La fecha, la hora y el envío los coordinamos contigo.</p>
            </details>
            <details>
              <summary>Cómo conservarla <i class="fa-solid fa-chevron-down"></i></summary>
              <p>Guárdala en la refrigeradora, dentro de un táper o bolsa con un papel toalla, y lávala justo antes de comerla.</p>
            </details>
          </div>
        </div>
      </section>
    } @else {
      <section class="wrap missing">
        <h1>No encontramos ese producto</h1>
        <a class="btn btn-primary" routerLink="/productos">Ver productos</a>
      </section>
    }
  `,
  styles: [`
    .crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 28px; font-size: .9rem; color: var(--muted); }
    .crumbs a { text-decoration: none; }
    .crumbs i { font-size: .6rem; }
    .detail { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(28px, 6vw, 72px); align-items: center; padding-block: 28px 96px; }
    .art { position: relative; display: grid; justify-items: center; padding: 40px 20px 24px; border-radius: 36px; background: linear-gradient(180deg, #C8EBF8, #E6F6E0); border: 1px solid #fff; box-shadow: var(--shadow-lg); }
    .turb { position: absolute; width: 74px; right: 6%; top: 6%; }
    .orb { width: min(380px, 90%); aspect-ratio: 1; padding: 5%; border-radius: 50%; animation: float 6s ease-in-out infinite;
      background: radial-gradient(circle at 30% 25%, #fff, rgba(255, 255, 255, .55) 45%, rgba(189, 230, 246, .6)); border: 1px solid #fff;
      box-shadow: 0 40px 60px -30px rgba(11, 79, 108, .45), inset 0 -18px 40px rgba(18, 164, 201, .18); }
    .orb__in { display: grid; place-items: center; height: 100%; padding: 12%; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #F4FBEC, #D9F0C9 60%, #BFE3A6); }
    .orb__in app-lettuce { width: 100%; }
    .hint { margin-top: 18px; font-size: .85rem; color: var(--muted); }
    h1 { font-size: clamp(2.3rem, 4.6vw, 3.6rem); }
    .price { margin-top: 10px; color: var(--muted); }
    .price b { font: 600 2rem var(--display); color: var(--laguna); }
    .desc { margin-top: 16px; color: var(--muted); font-size: 1.05rem; }
    .checks { display: grid; gap: 8px; margin: 20px 0; padding: 0; list-style: none; font-weight: 600; color: var(--laguna); }
    .checks i { margin-right: 8px; color: var(--hoja-ink); }
    .buy { display: flex; flex-wrap: wrap; align-items: center; gap: 18px; }
    .line { color: var(--muted); }
    .line b { font: 600 1.3rem var(--display); color: var(--laguna); font-variant-numeric: tabular-nums; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
    .notes { display: grid; gap: 10px; margin-top: 28px; }
    details { padding: 0 20px; border-radius: 18px; background: #fff; border: 1px solid var(--line); }
    summary { display: flex; justify-content: space-between; align-items: center; min-height: 56px; cursor: pointer; list-style: none; font: 600 1.02rem var(--display); color: var(--laguna); }
    summary::-webkit-details-marker { display: none; }
    summary i { font-size: .8rem; color: var(--agua-ink); transition: transform .3s var(--ease); }
    details[open] summary i { transform: rotate(180deg); }
    details p { padding-bottom: 18px; color: var(--muted); }
    .missing { display: grid; justify-items: start; gap: 20px; padding-block: 80px; }
    @keyframes float { 50% { transform: translateY(-14px); } }
    @media (max-width: 900px) { .detail { grid-template-columns: 1fr; } }
    @media (prefers-reduced-motion: reduce) { .orb { animation: none; } }
  `],
})
export class ProductDetailComponent {
  readonly slug = input.required<string>();
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  protected readonly product = computed(() => this.catalog.bySlug(this.slug()));
  protected readonly qty = signal(1);
  protected readonly Math = Math;
  protected readonly money = (value: number) => soles.format(value);

  protected add(): void {
    this.cart.add(this.slug(), this.qty());
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.ui.cartOpen.set(true);
  }

  protected buyNow(): void {
    this.cart.add(this.slug(), this.qty());
    void this.router.navigateByUrl('/hacer-pedido');
  }
}
