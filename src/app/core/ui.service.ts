import { Injectable, signal } from '@angular/core';

export type AccessMode = 'login' | 'registro';

@Injectable({ providedIn: 'root' })
export class UiService {
  readonly access = signal<AccessMode | null>(null);
  readonly menuOpen = signal(false);
  readonly cartOpen = signal(false);
  readonly welcomeName = signal<string | null>(null);
  /* la animación de bienvenida sirve al crear cuenta y al volver a entrar */
  readonly welcomeMode = signal<'register' | 'login'>('register');
  readonly toast = signal<string | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  notify(text: string): void {
    this.toast.set(text);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 3000);
  }

  lockScroll(locked: boolean): void {
    if (typeof document !== 'undefined') document.body.style.overflow = locked ? 'hidden' : '';
  }
}

export const reducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
