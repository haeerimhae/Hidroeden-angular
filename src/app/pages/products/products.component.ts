import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { ProductCardComponent } from '../../shared/product-card.component';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [RouterLink, ProductCardComponent],
  template: `
    <section class="page-head wrap">
      <p class="eyebrow">Productos</p>
      <h1>Hortalizas <em class="accent">hidropónicas</em></h1>
      <p class="lead">Cultivadas en agua en Satipo. Por ahora, nuestra lechuga; pronto, más hortalizas.</p>
    </section>

    <section class="wrap list">
      @for (product of catalog.products(); track product.slug) {
        <app-product-card [product]="product" />
      }
      <article class="soon">
        <span class="soon__ic"><i class="fa-solid fa-seedling"></i></span>
        <div>
          <h2>Nuevas hortalizas</h2>
          <p>Estamos preparando más cultivos hidropónicos. Déjanos tu correo en el inicio y te avisamos.</p>
          <a routerLink="/" fragment="proximamente">Quiero que me avisen <i class="fa-solid fa-arrow-right"></i></a>
        </div>
        <span class="tag">Próximamente</span>
      </article>
    </section>

    <section class="wrap info">
      <div><i class="fa-brands fa-whatsapp"></i><p><b>Constancia por WhatsApp</b> Validamos tu pago y coordinamos la entrega.</p></div>
      <div><i class="fa-solid fa-qrcode"></i><p><b>Pago con Yape o Plin</b> Pagas con QR al finalizar tu compra.</p></div>
      <div><i class="fa-solid fa-file-invoice"></i><p><b>Boleta o factura</b> Elige tu comprobante al hacer el pedido.</p></div>
    </section>
  `,
  styles: [`
    .list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; padding-block: 24px 48px; }
    .soon {
      position: relative; display: flex; gap: 18px; align-items: center; padding: 24px;
      border: 2px dashed #BFDCE8; border-radius: var(--radius); background: rgba(255, 255, 255, .55);
    }
    .soon__ic { display: grid; place-items: center; flex: none; width: 72px; height: 72px; border-radius: 50%; background: var(--hoja-soft); color: var(--hoja-ink); font-size: 1.6rem; }
    .soon h2 { font-size: 1.3rem; }
    .soon p { margin: 6px 0 10px; color: var(--muted); }
    .soon a { font-weight: 700; text-decoration: none; }
    .tag { position: absolute; top: 14px; right: 14px; padding: 6px 12px; border-radius: 999px; background: var(--laguna); color: #fff; font: 600 .75rem var(--display); }
    .info { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding-bottom: 80px; }
    .info div { display: flex; gap: 14px; align-items: flex-start; padding: 20px; border-radius: 20px; background: #fff; border: 1px solid var(--line); }
    .info i { font-size: 1.4rem; color: var(--agua-ink); margin-top: 3px; }
    .info b { display: block; font: 600 1.05rem var(--display); color: var(--laguna); }
    .info p { color: var(--muted); }
    @media (max-width: 900px) { .list, .info { grid-template-columns: 1fr; } }
    @media (max-width: 520px) { .soon { flex-direction: column; align-items: flex-start; padding-top: 44px; } }
  `],
})
export class ProductsComponent {
  protected readonly catalog = inject(CatalogService);
}
