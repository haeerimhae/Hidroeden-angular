import { DestroyRef, Directive, ElementRef, NgZone, afterNextRender, inject } from '@angular/core';
import { reducedMotion } from '../../../core/ui.service';

/* sumerge la portada en agua: ondas WebGL que siguen el cursor ~
   uso: <div class="hero" appWaterHero> con un <canvas class="water"> adentro.
   sin WebGL, con "reducir movimiento" o alto contraste, queda la portada normal */
@Directive({ selector: '[appWaterHero]', standalone: true })
export class WaterHeroDirective {
  constructor() {
    const hero = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const zone = inject(NgZone);
    let gone = false;
    let stop: (() => void) | null = null;
    inject(DestroyRef).onDestroy(() => { gone = true; stop?.(); });

    /* fuera de la zona de Angular: se dibuja 60 veces por segundo sin redibujar la app */
    afterNextRender(() => zone.runOutsideAngular(async () => {
      const canvas = hero.querySelector<HTMLCanvasElement>('canvas.water');
      if (!canvas || reducedMotion() || window.matchMedia('(forced-colors: active)').matches) return;
      try {
        const text = hero.querySelector('.hero__text')!;
        const [{ startWater }] = await Promise.all([
          import('./water-engine'),
          Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 2500))]),
          Promise.all(text.getAnimations().map((animation) => animation.finished)),
        ]);
        if (gone) return;
        stop = await startWater(hero, canvas);
        if (gone) stop?.();
      } catch (error) {
        console.warn('Portada sin efecto de agua:', error);
      }
    }));
  }
}
