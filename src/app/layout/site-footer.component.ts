import { Component, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { whatsappUrl } from '../core/whatsapp';
import { SITE } from '../data/site.data';
import { LogoComponent } from '../shared/logo.component';

@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [RouterLink, LogoComponent],
  template: `
    <footer class="foot" #foot>
      <!-- plantitas que brotan del borde del footer y se mecen con el viento ✿ -->
      <svg class="garden" viewBox="0 0 1440 110" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <radialGradient id="ft-out" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#8ED45C" /><stop offset="1" stop-color="#3E7F1E" /></radialGradient>
          <radialGradient id="ft-in" cx=".5" cy=".8" r=".9"><stop offset="0" stop-color="#D3F3AE" /><stop offset="1" stop-color="#7CCB4A" /></radialGradient>
          <!-- lechuga -->
          <g id="ft-lettuce">
            <g fill="url(#ft-out)">
              <ellipse cx="0" cy="-17" rx="10" ry="19" transform="rotate(-70)" /><ellipse cx="0" cy="-17" rx="10" ry="19" transform="rotate(-40)" />
              <ellipse cx="0" cy="-17" rx="10" ry="19" transform="rotate(-12)" /><ellipse cx="0" cy="-17" rx="10" ry="19" transform="rotate(12)" />
              <ellipse cx="0" cy="-17" rx="10" ry="19" transform="rotate(40)" /><ellipse cx="0" cy="-17" rx="10" ry="19" transform="rotate(70)" />
            </g>
            <g fill="url(#ft-in)"><ellipse cx="0" cy="-15" rx="8" ry="15" transform="rotate(-34)" /><ellipse cx="0" cy="-16" rx="8" ry="16" /><ellipse cx="0" cy="-15" rx="8" ry="15" transform="rotate(34)" /></g>
          </g>
          <!-- brote de dos hojas -->
          <g id="ft-sprout">
            <path d="M0 0 C0 -10 1 -22 0 -32" fill="none" stroke="#5DA832" stroke-width="2.4" stroke-linecap="round" />
            <path d="M0 -26 C-6 -38 -20 -40 -26 -34 C-20 -24 -8 -22 0 -26Z" fill="#7CCB4A" />
            <path d="M0 -30 C6 -44 20 -46 26 -40 C20 -30 8 -28 0 -30Z" fill="#9BDB68" />
          </g>
          <!-- hojita larga -->
          <g id="ft-blade">
            <path d="M0 0 C-6 -16 -4 -34 4 -46 C8 -30 8 -14 0 0Z" fill="#6CBF3F" />
            <path d="M0 0 C6 -12 14 -24 22 -30 C18 -16 10 -6 0 0Z" fill="#8ED45C" />
          </g>
        </defs>
        @for (p of plants; track $index) {
          <g [attr.transform]="'translate(' + p.x + ' 110) scale(' + p.s + ')'">
            <g class="plant" [style.--d]="p.d"><use [attr.href]="'#ft-' + p.type" /></g>
          </g>
        }
      </svg>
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
        <span class="credits">Fotos: <a href="https://www.pexels.com/search/hydroponic%20lettuce/" target="_blank" rel="noopener">Pexels</a>.</span>
      </div>
    </footer>
  `,
  styles: [`
    .credits { opacity: .75; }
    .credits a { color: inherit; }
    .foot { position: relative; margin-top: 120px; padding: 70px 0 28px; background: linear-gradient(180deg, #2F6B2A 0%, #1E4D22 100%); color: #DCEFCF; }
    .garden { position: absolute; left: 0; bottom: calc(100% - 2px); width: 100%; height: 86px; overflow: visible; pointer-events: none; }
    .plant { transform-box: fill-box; transform-origin: 50% 100%; transform: scale(0); }
    .foot.in .plant { animation: sprout .9s var(--ease) calc(var(--d) * 1s) forwards, sway 4s ease-in-out calc(var(--d) * 1s + .9s) infinite alternate; }
    @keyframes sprout { from { transform: scale(0); } to { transform: scale(1); } }
    @keyframes sway { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
    @media (prefers-reduced-motion: reduce) { .plant, .foot.in .plant { transform: none; animation: none; } }
    .grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr 1.2fr; gap: 32px; }
    .brand p { margin-top: 14px; max-width: 34ch; }
    .motto { font: italic 400 1.35rem var(--serif); color: #fff; }
    h3 { margin-bottom: 14px; font: 600 1rem var(--display); color: #fff; letter-spacing: 0; }
    nav, .grid > div:last-child { display: grid; align-content: start; gap: 10px; }
    a { color: #DCEFCF; text-decoration: none; width: max-content; background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size .3s var(--ease), color .2s; }
    a:hover { color: #fff; background-size: 100% 1px; }
    i { width: 20px; color: #B5E88C; }
    .legal { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-top: 44px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, .14); font-size: .85rem; color: #BCD9AE; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 520px) { .grid { grid-template-columns: 1fr; } }
  `],
})
export class SiteFooterComponent {
  protected readonly site = SITE;
  protected readonly year = new Date().getFullYear();
  /* plantitas del borde: posición, tamaño, tipo y cuándo brotan */
  protected readonly plants = Array.from({ length: 34 }, (_, i) => ({
    x: 14 + i * 42 + ((i * 17) % 13),
    s: (0.7 + ((i * 29) % 9) / 16).toFixed(2),
    type: ['lettuce', 'sprout', 'blade', 'lettuce', 'sprout'][(i * 7) % 5],
    d: ((i * 0.37) % 1.1).toFixed(2),
  }));
  private readonly foot = viewChild<ElementRef<HTMLElement>>('foot');

  constructor() {
    const destroyRef = inject(DestroyRef);
    /* brotan cuando el footer aparece en pantalla */
    afterNextRender(() => {
      const el = this.foot()?.nativeElement;
      if (!el) return;
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.05 });
      io.observe(el);
      destroyRef.onDestroy(() => io.disconnect());
    });
  }
  protected readonly wsp = whatsappUrl('Hola HidroEden, quiero hacer una consulta 🥬');
}
