import {
  ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, afterNextRender, inject, input, signal, viewChild,
} from '@angular/core';
import { reducedMotion } from '../core/ui.service';
import { LettuceComponent } from './lettuce.component';
import { LettuceRenderer } from './lettuce3d/lettuce-renderer';

/* lechuga en 3D (WebGL): al pasar el mouse gira y se inclina hacia el cursor ✿
   si el navegador no tiene WebGL, se muestra la lechuga ilustrada de siempre */
@Component({
  selector: 'app-lettuce-3d',
  standalone: true,
  imports: [LettuceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (fallback()) {
      <app-lettuce [seed]="7" [label]="label()" />
    } @else {
      <canvas #cv role="img" [attr.aria-label]="label()"></canvas>
      <span class="shadow" aria-hidden="true"></span>
    }
  `,
  styles: [`
    :host { position: relative; display: block; aspect-ratio: 1; touch-action: pan-y; }
    canvas { position: relative; z-index: 1; display: block; width: 100%; height: 100%; }
    .shadow { position: absolute; left: 16%; right: 16%; bottom: 12%; height: 12%; border-radius: 50%;
      background: radial-gradient(rgba(11, 79, 108, .28), transparent 70%); }
  `],
})
export class Lettuce3dComponent implements OnDestroy {
  readonly label = input('Lechuga hidropónica');
  /** elemento que activa el giro al pasar el mouse (por defecto, la propia lechuga) */
  readonly hoverTarget = input<HTMLElement | null>(null);

  protected readonly fallback = signal(false);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('cv');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);

  private renderer: LettuceRenderer | null = null;
  private frame = 0;
  private last = 0;
  private hovering = false;
  private yaw = 0.4;
  private pitch = 0.12;
  private spin = 0; // velocidad de giro (rad/s)
  private tiltX = 0;
  private tiltY = 0.12;
  private cleanup: (() => void)[] = [];
  private ro?: ResizeObserver;

  constructor() {
    afterNextRender(() => this.zone.runOutsideAngular(() => this.start()));
  }

  private start(): void {
    const cv = this.canvas()?.nativeElement;
    this.renderer = cv ? LettuceRenderer.create(cv) : null;
    if (!this.renderer) {
      this.zone.run(() => this.fallback.set(true));
      return;
    }
    this.renderer.resize();
    this.draw();
    this.ro = new ResizeObserver(() => { this.renderer?.resize(); this.draw(); });
    this.ro.observe(cv!);

    const target = this.hoverTarget() ?? this.host.nativeElement;
    const calm = reducedMotion();
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      target.addEventListener(type, fn as EventListener, { passive: true });
      this.cleanup.push(() => target.removeEventListener(type, fn as EventListener));
    };
    on('pointerenter', () => { this.hovering = true; if (!calm) this.spin = Math.max(this.spin, 5); this.kick(); });
    on('pointerleave', () => { this.hovering = false; this.tiltX = 0; this.tiltY = 0.12; this.kick(); });
    on('pointermove', (e: PointerEvent) => {
      const r = this.host.nativeElement.getBoundingClientRect();
      const x = Math.min(1, Math.max(-1, ((e.clientX - (r.left + r.width / 2)) / r.width) * 2));
      const y = Math.min(1, Math.max(-1, ((e.clientY - (r.top + r.height / 2)) / r.height) * 2));
      this.tiltX = x * (calm ? 0.25 : 0.6);
      this.tiltY = 0.12 + y * (calm ? 0.1 : 0.22);
      this.kick();
    });
  }

  private kick(): void {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    this.frame = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const calm = reducedMotion();
    // al estar encima gira despacito sin parar; al salir frena suave
    const cruise = this.hovering && !calm ? 1.1 : 0;
    this.spin += (cruise - this.spin) * Math.min(1, dt * (this.hovering ? 1.6 : 2.4));
    this.yaw += (this.spin + this.tiltX * 0.9) * dt;
    this.pitch += (this.tiltY - this.pitch) * Math.min(1, dt * 6);
    this.draw();
    const moving = Math.abs(this.spin) > 0.01 || Math.abs(this.tiltY - this.pitch) > 0.002 || (this.hovering && Math.abs(this.tiltX) > 0.02);
    if (moving) {
      this.last = now;
      this.frame = requestAnimationFrame(this.tick);
    }
  };

  private draw(): void {
    this.renderer?.render(this.yaw, this.pitch);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
    this.cleanup.forEach((fn) => fn());
    this.ro?.disconnect();
    this.renderer?.dispose();
  }
}
