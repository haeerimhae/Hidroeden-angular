import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, computed, input, signal, viewChild } from '@angular/core';
import { LETTUCE_PHOTOS, Photo, photoUrl } from '../data/photos.data';

/* carrusel de fotos de lechuga: se desliza con el dedo, flechas o puntitos, y avanza solo ✿
   si una foto no carga, se quita del carrusel */
@Component({
  selector: 'app-photo-carousel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="car" (mouseenter)="hold(true)" (mouseleave)="hold(false)" (focusin)="hold(true)" (focusout)="hold(false)"
         role="region" aria-roledescription="carrusel" [attr.aria-label]="label()">
      <div class="track" #track (scroll)="onScroll()" tabindex="0" (keydown.arrowRight)="go(current() + 1)" (keydown.arrowLeft)="go(current() - 1)">
        @for (p of visible(); track p.id; let i = $index) {
          <figure class="slide" [attr.aria-label]="(i + 1) + ' de ' + visible().length">
            <img [src]="url(p)" [alt]="p.alt" [attr.loading]="i === 0 ? 'eager' : 'lazy'" decoding="async" (error)="drop(p)">
          </figure>
        }
      </div>
      @if (showTag()) { <span class="tag">Foto referencial</span> }
      @if (visible().length > 1 && controls()) {
        <button type="button" class="nav nav--prev" aria-label="Foto anterior" (click)="go(current() - 1)"><i class="fa-solid fa-chevron-left"></i></button>
        <button type="button" class="nav nav--next" aria-label="Foto siguiente" (click)="go(current() + 1)"><i class="fa-solid fa-chevron-right"></i></button>
        <div class="dots">
          @for (p of visible(); track p.id; let i = $index) {
            <button type="button" [class.on]="i === current()" [attr.aria-label]="'Ver foto ' + (i + 1)" (click)="go(i)"></button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .car { position: relative; height: 100%; overflow: hidden; border-radius: inherit; background: var(--hoja-soft); }
    .track { display: flex; height: 100%; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
    .track::-webkit-scrollbar { display: none; }
    .slide { flex: 0 0 100%; height: 100%; margin: 0; scroll-snap-align: center; overflow: hidden; }
    .slide img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .8s var(--ease); }
    .car:hover .slide img { transform: scale(1.04); }
    .tag {
      position: absolute; left: 12px; top: 12px; padding: 4px 10px; border-radius: 999px;
      background: rgba(255, 255, 255, .85); color: var(--ink); font-size: .72rem; font-weight: 700; backdrop-filter: blur(6px);
    }
    .nav {
      position: absolute; top: 50%; translate: 0 -50%; display: grid; place-items: center; width: 40px; height: 40px;
      border: 0; border-radius: 50%; background: rgba(255, 255, 255, .9); color: var(--laguna); box-shadow: var(--shadow);
      opacity: 0; transition: opacity .2s, transform .15s; cursor: pointer;
    }
    .nav--prev { left: 10px; } .nav--next { right: 10px; }
    .car:hover .nav, .nav:focus-visible { opacity: 1; }
    .nav:active { transform: scale(.94); }
    .dots { position: absolute; left: 0; right: 0; bottom: 10px; display: flex; justify-content: center; gap: 6px; }
    .dots button {
      width: 8px; height: 8px; padding: 0; border: 0; border-radius: 999px; background: rgba(255, 255, 255, .7);
      box-shadow: 0 1px 3px rgba(0, 0, 0, .25); cursor: pointer; transition: width .3s var(--ease), background-color .3s;
    }
    .dots button.on { width: 22px; background: #fff; }
    /* zona táctil más grande sin agrandar el puntito */
    .dots button { position: relative; }
    .dots button::after { content: ''; position: absolute; inset: -10px -4px; }
    @media (hover: none) { .nav { display: none; } .car:hover .slide img { transform: none; } }
  `],
})
export class PhotoCarouselComponent implements OnDestroy {
  readonly photos = input<Photo[]>(LETTUCE_PHOTOS);
  readonly label = input('Fotos de lechuga hidropónica');
  readonly interval = input(4500);
  readonly width = input(900);
  readonly controls = input(true);
  readonly showTag = input(true);

  private readonly broken = signal<number[]>([]);
  protected readonly visible = computed(() => this.photos().filter((p) => !this.broken().includes(p.id)));
  protected readonly current = signal(0);
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  private timer?: ReturnType<typeof setInterval>;
  private holding = false;

  constructor() {
    afterNextRender(() => this.start());
  }

  protected url(p: Photo): string {
    return photoUrl(p, this.width());
  }

  protected drop(p: Photo): void {
    this.broken.update((list) => [...list, p.id]);
  }

  protected hold(on: boolean): void {
    this.holding = on;
  }

  protected go(i: number): void {
    const n = this.visible().length;
    if (!n) return;
    const next = (i + n) % n;
    const el = this.track()?.nativeElement;
    el?.scrollTo({ left: next * el.clientWidth, behavior: this.calm() ? 'auto' : 'smooth' });
    this.current.set(next);
  }

  protected onScroll(): void {
    const el = this.track()?.nativeElement;
    if (el && el.clientWidth) this.current.set(Math.round(el.scrollLeft / el.clientWidth));
  }

  private calm(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private start(): void {
    if (this.calm() || this.interval() <= 0) return;
    this.timer = setInterval(() => {
      if (!this.holding && !document.hidden) this.go(this.current() + 1);
    }, this.interval());
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }
}
