import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UiService } from './core/ui.service';
import { whatsappUrl } from './core/whatsapp';
import { AccessModalComponent } from './layout/access-modal.component';
import { SiteFooterComponent } from './layout/site-footer.component';
import { SiteHeaderComponent } from './layout/site-header.component';
import { WelcomeComponent } from './layout/welcome.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SiteHeaderComponent, SiteFooterComponent, AccessModalComponent, WelcomeComponent],
  template: `
    <app-site-header />
    <main id="contenido"><router-outlet /></main>
    <app-site-footer />

    @if (ui.access()) { <app-access-modal /> }
    @if (ui.welcomeName() !== null) { <app-welcome /> }

    <a class="wsp" [href]="wsp" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>

    @if (ui.toast(); as toast) {
      <div class="toast" role="status"><i class="fa-solid fa-circle-check"></i> {{ toast }}</div>
    }
  `,
  styles: [`
    .wsp {
      position: fixed; right: 22px; bottom: 22px; z-index: 40; display: grid; place-items: center;
      width: 58px; height: 58px; border-radius: 50%; background: #1FAF55; color: #fff; font-size: 30px; text-decoration: none;
      box-shadow: 0 14px 28px -12px rgba(8, 58, 80, .55); transition: transform .25s var(--ease);
    }
    .wsp:hover { transform: translateY(-3px) scale(1.04); }
    .toast {
      position: fixed; left: 50%; bottom: 26px; z-index: 90; transform: translateX(-50%);
      display: flex; align-items: center; gap: 10px; max-width: calc(100% - 32px); padding: 14px 22px;
      background: var(--laguna); color: #fff; border-radius: 999px; box-shadow: var(--shadow-lg); animation: toast-in .35s var(--ease);
    }
    .toast i { color: #A9E27E; }
    @keyframes toast-in { from { opacity: 0; transform: translate(-50%, 14px); } }
    @media (max-width: 640px) { .wsp { width: 52px; height: 52px; font-size: 27px; right: 16px; bottom: 16px; } .toast { bottom: 84px; } }
  `],
})
export class AppComponent {
  protected readonly ui = inject(UiService);
  protected readonly wsp = whatsappUrl('Hola HidroEden, quiero hacer una consulta 🥬');
}
