import { Component, HostListener, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UiService } from '../core/ui.service';
import { LettuceComponent } from '../shared/lettuce.component';

/* bienvenida después de crear la cuenta: burbujas que suben y una lechuga que brota del agua ✿ */
@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [LettuceComponent],
  template: `
    <div class="welcome" role="dialog" aria-modal="true" aria-labelledby="bienvenida" (click)="close()">
      @for (b of bubbles; track $index) {
        <span class="bubble" aria-hidden="true" [style.left.%]="b.x" [style.width.px]="b.size" [style.height.px]="b.size"
              [style.animation-delay.s]="b.delay" [style.animation-duration.s]="b.duration"></span>
      }
      <div class="center" (click)="$event.stopPropagation()">
        <div class="plant"><app-lettuce [seed]="23" label="Lechuga brotando" /></div>
        <p class="hello" id="bienvenida" aria-label="Te damos la bienvenida">
          @for (char of title; track $index) { <span [style.animation-delay.ms]="600 + $index * 45">{{ char === ' ' ? ' ' : char }}</span> }
        </p>
        <p class="name">{{ name() }}</p>
        <p class="sub">Tu cuenta está lista. Tus datos se llenan solos en tu próximo pedido.</p>
        <div class="actions">
          <button type="button" class="btn btn-primary" (click)="order()">Hacer mi pedido <i class="fa-solid fa-arrow-right"></i></button>
          <button type="button" class="btn btn-line" (click)="close()">Cerrar</button>
        </div>
      </div>
      <svg class="water" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 60 C240 20 480 100 720 60 S1200 20 1440 60 V160 H0Z" fill="rgba(18,164,201,.25)" />
        <path d="M0 90 C260 60 520 120 760 90 S1220 60 1440 90 V160 H0Z" fill="rgba(11,79,108,.25)" />
      </svg>
    </div>
  `,
  styles: [`
    .welcome {
      position: fixed; inset: 0; z-index: 95; display: grid; place-items: center; overflow: hidden; padding: 24px;
      background: radial-gradient(120% 80% at 50% 0%, #fff 0%, var(--cielo) 55%, #9ED8EE 100%);
      animation: fade .4s var(--ease);
    }
    .center { position: relative; z-index: 2; display: grid; justify-items: center; text-align: center; max-width: 560px; }
    .plant { width: min(210px, 50vw); animation: sprout 1.1s var(--ease) both; }
    .hello { margin-top: 10px; font: 700 clamp(1rem, 2.6vw, 1.3rem)/1.2 var(--display); letter-spacing: .3em; color: var(--agua-ink); }
    .hello span { display: inline-block; animation: letter .5s var(--ease) both; white-space: pre; }
    .name { margin-top: 6px; font: 700 clamp(3rem, 11vw, 6rem)/1 var(--display); letter-spacing: -.02em; color: var(--laguna); animation: rise .7s var(--ease) 1.3s both; word-break: break-word; }
    .sub { margin-top: 14px; color: var(--muted); animation: rise .7s var(--ease) 1.5s both; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 24px; animation: rise .7s var(--ease) 1.7s both; }
    .bubble {
      position: absolute; bottom: -80px; border-radius: 50%;
      background: radial-gradient(circle at 30% 30%, #fff 0%, rgba(255, 255, 255, .5) 30%, rgba(18, 164, 201, .18) 100%);
      border: 1px solid rgba(255, 255, 255, .9); animation: up linear infinite;
    }
    .water { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 22vh; }
    @keyframes sprout { from { opacity: 0; transform: translateY(60px) scale(.5); } }
    @keyframes letter { from { opacity: 0; transform: translateY(12px); } }
    @keyframes rise { from { opacity: 0; transform: translateY(16px); } }
    @keyframes up { to { transform: translateY(-115vh) translateX(20px); } }
    @keyframes fade { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .bubble { display: none; } }
  `],
})
export class WelcomeComponent {
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  protected readonly title = 'TE DAMOS LA BIENVENIDA'.split('');
  protected readonly name = computed(() => (this.ui.welcomeName() ?? '').toLocaleUpperCase('es-PE'));
  protected readonly bubbles = Array.from({ length: 18 }, (_, i) => ({
    x: (i * 53) % 100, size: 14 + ((i * 37) % 46), delay: (i * 0.7) % 6, duration: 7 + ((i * 13) % 7),
  }));

  constructor() {
    this.ui.lockScroll(true);
  }

  protected order(): void {
    this.close();
    void this.router.navigateByUrl('/productos/lechuga-hidroponica');
  }

  @HostListener('document:keydown.escape')
  protected close(): void {
    this.ui.lockScroll(false);
    this.ui.welcomeName.set(null);
  }
}
