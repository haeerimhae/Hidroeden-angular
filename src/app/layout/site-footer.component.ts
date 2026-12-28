import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { whatsappUrl } from '../core/whatsapp';
import { SITE } from '../data/site.data';
import { LogoComponent } from '../shared/logo.component';

@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [RouterLink, LogoComponent],
  template: `
    <footer class="foot">
      <!-- olas en movimiento: 3 capas que se deslizan a distinto ritmo ~ -->
      <div class="waves" aria-hidden="true">
        @for (layer of waves; track layer) {
          <svg class="wave wave--{{ layer }}" viewBox="0 0 2880 80" preserveAspectRatio="none">
            <path d="M0 40 Q180 12 360 40 T720 40 T1080 40 T1440 40 T1800 40 T2160 40 T2520 40 T2880 40 V80 H0Z" />
          </svg>
        }
      </div>
      <div class="wrap grid">
        <div class="brand">
          <app-logo [light]="true" />
          <p>Lechugas hidropónicas cultivadas en agua en {{ site.region }}.</p>
          <p class="motto">“{{ site.motto }}”</p>
        </div>
        <nav aria-label="Pie de página">
          <h3>Explora</h3>
          <a routerLink="/">Inicio</a>
          <a routerLink="/productos">Productos</a>
          <a routerLink="/nosotros">Nosotros</a>
          <a routerLink="/contacto">Contacto</a>
        </nav>
        <nav aria-label="Ayuda">
          <h3>Ayuda</h3>
          <a routerLink="/mi-cuenta">Mi cuenta</a>
          <a routerLink="/legal/como-comprar">Cómo comprar</a>
          <a routerLink="/legal/terminos">Términos y condiciones</a>
          <a routerLink="/legal/privacidad">Privacidad</a>
        </nav>
        <div>
          <h3>Pedidos</h3>
          <a [href]="wsp" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> {{ site.phone }}</a>
          <p><i class="fa-solid fa-location-dot"></i> {{ site.region }}</p>
          <p><i class="fa-solid fa-mobile-screen"></i> Pago con Yape o Plin</p>
        </div>
      </div>
      <div class="wrap legal">
        <span>© {{ year }} HidroEden. Todos los derechos reservados.</span>
        <span class="credits">Fotos de lechugas referenciales: <a href="https://www.pexels.com/search/hydroponic%20lettuce/" target="_blank" rel="noopener">Pexels</a>.</span>
      </div>
    </footer>
  `,
  styles: [`
    .credits { opacity: .75; }
    .credits a { color: inherit; }
    .foot { position: relative; margin-top: 100px; padding: 70px 0 28px; background: var(--laguna-deep); color: #CFE7F2; }
    .waves { position: absolute; left: 0; right: 0; top: -58px; height: 60px; overflow: hidden; pointer-events: none; }
    .wave { position: absolute; left: 0; bottom: 0; width: 200%; max-width: none; height: 100%; animation: wave-move linear infinite; }
    .wave--back { height: 100%; fill: var(--agua); opacity: .28; animation-duration: 16s; animation-direction: reverse; }
    .wave--mid { height: 82%; fill: var(--laguna); opacity: .6; animation-duration: 11s; transform: translateX(-12%); }
    .wave--front { height: 62%; fill: var(--laguna-deep); animation-duration: 20s; }
    @keyframes wave-move { from { transform: translateX(0); } to { transform: translateX(-50%); } }
    @media (prefers-reduced-motion: reduce) { .wave { animation: none; } }
    .grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr 1.2fr; gap: 32px; }
    .brand p { margin-top: 14px; max-width: 34ch; }
    .motto { font: italic 400 1.35rem var(--serif); color: #fff; }
    h3 { margin-bottom: 14px; font: 600 1rem var(--display); color: #fff; letter-spacing: 0; }
    nav, .grid > div:last-child { display: grid; align-content: start; gap: 10px; }
    a { color: #CFE7F2; text-decoration: none; width: max-content; background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size .3s var(--ease), color .2s; }
    a:hover { color: #fff; background-size: 100% 1px; }
    i { width: 20px; color: #8FE0F5; }
    .legal { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-top: 44px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, .14); font-size: .85rem; color: #9FC4D4; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 520px) { .grid { grid-template-columns: 1fr; } }
  `],
})
export class SiteFooterComponent {
  protected readonly site = SITE;
  protected readonly year = new Date().getFullYear();
  protected readonly waves = ['back', 'mid', 'front'];
  protected readonly wsp = whatsappUrl('Hola HidroEden, quiero hacer una consulta 🥬');
}
