import { Component, HostListener, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UiService } from '../core/ui.service';
import { LettuceComponent } from '../shared/lettuce.component';

/* bienvenida después de crear la cuenta: lechugas que brotan una tras otra en su canal hidropónico ✿ */
@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [LettuceComponent],
  template: `
    <div class="welcome" role="dialog" aria-modal="true" aria-labelledby="bienvenida" (click)="close()">
      <svg class="greenhouse" viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 300 V120 Q150 10 300 120 Q450 10 600 120 V300" />
        <path d="M150 300 V62 M300 300 V120 M450 300 V62" />
      </svg>
      @for (l of leaves; track $index) {
        <svg class="leaf" viewBox="0 0 24 24" aria-hidden="true" [style.left.%]="l.x" [style.width.px]="l.size"
             [style.animation-delay.s]="l.delay" [style.animation-duration.s]="l.duration">
          <path d="M12 2C6 6 4 12 6 20c8-1 12-7 12-14 0-1.5-.3-2.8-.7-4C15.5 2.5 13.8 2 12 2Z" />
          <path class="vein" d="M7 19C9 13 12 9 16 5" />
        </svg>
      }
      <div class="center" (click)="$event.stopPropagation()">
        <div class="plant"><app-lettuce [seed]="23" label="Lechuga brotando" /><span class="cup" aria-hidden="true"></span></div>
        <p class="hello" id="bienvenida" [attr.aria-label]="returning() ? 'Hola de nuevo' : 'Te damos la bienvenida'">
          @for (char of title(); track $index) { <span [style.animation-delay.ms]="600 + $index * 45">{{ char === ' ' ? ' ' : char }}</span> }
        </p>
        <p class="name">{{ name() }}</p>
        <p class="sub">{{ returning() ? 'Qué bueno verte otra vez. Tus datos ya están listos para tu próximo pedido.' : 'Tu cuenta está lista. Tus datos se llenan solos en tu próximo pedido.' }}</p>
        <div class="actions">
          <button type="button" class="btn btn-primary" (click)="order()">Hacer mi pedido <i class="fa-solid fa-arrow-right"></i></button>
          <button type="button" class="btn btn-line" (click)="close()">Cerrar</button>
        </div>
      </div>
      <!-- canal hidropónico: cada lechuga brota de su canastilla -->
      <div class="bed" aria-hidden="true">
        <div class="bed__plants">
          @for (seed of sprouts; track $index) {
            <div class="sprout" [style.--i]="$index"><app-lettuce [seed]="seed" /><span class="cup"></span></div>
          }
        </div>
        <div class="pipe"></div>
      </div>
    </div>
  `,
  styles: [`
    .welcome {
      position: fixed; inset: 0; z-index: 95; display: grid; place-items: center; overflow: hidden; padding: 24px;
      background: radial-gradient(120% 80% at 50% 0%, #fff 0%, #EAF7DE 55%, #CBE8B4 100%);
      animation: fade .4s var(--ease);
    }
    .center { position: relative; z-index: 2; display: grid; justify-items: center; text-align: center; max-width: 560px; }
    .greenhouse { position: absolute; inset: auto 0 0; width: 100%; height: 75%; fill: none; stroke: rgba(62, 127, 30, .12); stroke-width: 2; pointer-events: none; }
    .plant { position: relative; width: min(210px, 50vw); animation: sprout 1.1s var(--ease) both; }
    .plant .cup { position: absolute; left: 50%; bottom: 2%; width: 44%; height: 16%; translate: -50% 0; z-index: -1; }
    .cup {
      display: block; border-radius: 6px 6px 16px 16px;
      background: repeating-linear-gradient(90deg, #2F3A36 0 4px, #46554F 4px 8px);
      box-shadow: inset 0 3px 0 rgba(255, 255, 255, .15), 0 4px 8px rgba(0, 0, 0, .18);
    }
    .hello { margin-top: 10px; font: 700 clamp(1rem, 2.6vw, 1.3rem)/1.2 var(--display); letter-spacing: .3em; color: var(--hoja-ink); }
    .hello span { display: inline-block; animation: letter .5s var(--ease) both; white-space: pre; }
    .name { margin-top: 6px; font: 700 clamp(3rem, 11vw, 6rem)/1 var(--display); letter-spacing: -.02em; color: var(--laguna); animation: rise .7s var(--ease) 1.3s both; word-break: break-word; }
    .sub { margin-top: 14px; color: var(--muted); animation: rise .7s var(--ease) 1.5s both; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 24px; animation: rise .7s var(--ease) 1.7s both; }
    /* hojitas que suben flotando */
    .leaf { position: absolute; bottom: -40px; height: auto; fill: #8FD162; opacity: .7; animation: up linear infinite; }
    .leaf .vein { fill: none; stroke: #5FA235; stroke-width: 1.2; stroke-linecap: round; }
    /* canal hidropónico de abajo */
    .bed { position: absolute; left: -2%; right: -2%; bottom: 3vh; z-index: 1; pointer-events: none; }
    .bed__plants { display: flex; justify-content: space-around; padding-inline: 4%; margin-bottom: -22px; position: relative; z-index: 1; }
    .sprout { position: relative; width: clamp(56px, 9vw, 110px); transform-origin: 50% 100%; animation: grow .9s var(--ease) both; animation-delay: calc(.35s + var(--i) * .18s); }
    .sprout .cup { position: absolute; left: 50%; bottom: 0; width: 56%; height: 18%; translate: -50% 0; z-index: -1; }
    .pipe {
      height: clamp(46px, 7vh, 70px); border-radius: 999px;
      background: linear-gradient(180deg, #FFFFFF 0%, #F3F6F5 30%, #DCE4E2 75%, #C7D2CF 100%);
      box-shadow: 0 20px 28px -20px rgba(11, 51, 70, .5), inset 0 2px 0 #fff;
    }
    @keyframes sprout { from { opacity: 0; transform: translateY(60px) scale(.5); } }
    @keyframes letter { from { opacity: 0; transform: translateY(12px); } }
    @keyframes rise { from { opacity: 0; transform: translateY(16px); } }
    @keyframes up { to { transform: translateY(-115vh) translateX(30px) rotate(220deg); } }
    @keyframes grow { from { transform: scale(0) translateY(30%); opacity: 0; } 70% { transform: scale(1.08); opacity: 1; } }
    @keyframes fade { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .leaf { display: none; } .sprout { animation: none; } }
    @media (max-width: 560px) { .sprout:nth-child(n + 6) { display: none; } }
  `],
})
export class WelcomeComponent {
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  protected readonly returning = computed(() => this.ui.welcomeMode() === 'login');
  protected readonly title = computed(() => (this.returning() ? 'HOLA DE NUEVO' : 'TE DAMOS LA BIENVENIDA').split(''));
  protected readonly name = computed(() => (this.ui.welcomeName() ?? '').toLocaleUpperCase('es-PE'));
  protected readonly leaves = Array.from({ length: 14 }, (_, i) => ({
    x: (i * 53) % 100, size: 14 + ((i * 37) % 22), delay: (i * 0.8) % 7, duration: 9 + ((i * 13) % 6),
  }));
  protected readonly sprouts = [5, 11, 17, 29, 37, 43, 53];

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
