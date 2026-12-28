import { AfterViewInit, Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AccountService } from '../core/account.service';
import { AccessMode, UiService } from '../core/ui.service';
import { LogoComponent } from '../shared/logo.component';
import { PhotoCarouselComponent } from '../shared/photo-carousel.component';

/* ventanita para iniciar sesión o crear cuenta: fotos de lechugas a un lado, formulario al otro ✿ */
@Component({
  selector: 'app-access-modal',
  standalone: true,
  imports: [ReactiveFormsModule, LogoComponent, PhotoCarouselComponent],
  template: `
    <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="acceso-titulo">
      <div class="bg" (click)="close()"></div>
      <div class="box">
        <aside class="side">
          <app-photo-carousel class="side__photo" label="Fotos de lechugas hidropónicas" [controls]="false" [interval]="3800" [width]="700" />
          <div class="side__text">
            <p><i class="fa-solid fa-seedling"></i> Hidroponía en Satipo</p>
            <b>Lechugas frescas, cultivadas sin tierra</b>
          </div>
        </aside>
        <div class="main">
        <button type="button" class="x" aria-label="Cerrar" (click)="close()"><i class="fa-solid fa-xmark"></i></button>
        <app-logo />
        <h2 id="acceso-titulo">{{ mode() === 'login' ? 'Hola de nuevo' : 'Crea tu cuenta' }}</h2>
        <p class="sub">{{ mode() === 'login' ? 'Entra para pedir más rápido y ver tus pedidos.' : 'Guarda tus datos y repite tus pedidos en un toque.' }}</p>

        <div class="tabs" role="tablist" aria-label="Acceso">
          <button type="button" role="tab" [class.on]="mode() === 'login'" [attr.aria-selected]="mode() === 'login'" (click)="setMode('login')">Iniciar sesión</button>
          <button type="button" role="tab" [class.on]="mode() === 'registro'" [attr.aria-selected]="mode() === 'registro'" (click)="setMode('registro')">Crear cuenta</button>
          <span class="tabs__pill" [class.right]="mode() === 'registro'" aria-hidden="true"></span>
        </div>

        @if (mode() === 'login') {
          <form [formGroup]="loginForm" (ngSubmit)="login()" class="form" novalidate>
            <label class="field">
              <span>Correo electrónico</span>
              <input #first class="input" type="email" formControlName="email" autocomplete="email" placeholder="tucorreo@ejemplo.com">
            </label>
            @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
            <button class="btn btn-primary btn-block" type="submit">Entrar <i class="fa-solid fa-arrow-right"></i></button>
            <p class="switch">¿No tienes cuenta? <button type="button" (click)="setMode('registro')">Créala aquí</button></p>
          </form>
        } @else {
          <form [formGroup]="registerForm" (ngSubmit)="register()" class="form" novalidate>
            <label class="field">
              <span>Nombre y apellido</span>
              <input #first class="input" formControlName="name" autocomplete="name">
            </label>
            <label class="field">
              <span>Correo electrónico</span>
              <input class="input" type="email" formControlName="email" autocomplete="email" placeholder="tucorreo@ejemplo.com">
            </label>
            <label class="field">
              <span>Celular / WhatsApp</span>
              <input class="input" type="tel" inputmode="numeric" maxlength="9" formControlName="phone" autocomplete="tel" placeholder="9XX XXX XXX">
            </label>
            @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
            <button class="btn btn-primary btn-block" type="submit">Crear cuenta</button>
          </form>
        }
        <p class="note"><i class="fa-solid fa-circle-info"></i> Por ahora tu cuenta se guarda en este navegador.</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .overlay { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: 16px; }
    .bg { position: absolute; inset: 0; background: rgba(14, 44, 26, .55); backdrop-filter: blur(8px); animation: fade .25s; }
    .box {
      position: relative; display: grid; grid-template-columns: 0.9fr 1.1fr; overflow: hidden; width: min(820px, 100%); max-height: calc(100dvh - 32px);
      border-radius: 28px; background: #fff; box-shadow: 0 40px 80px -30px rgba(8, 58, 80, .7);
      animation: pop .35s var(--ease);
    }
    .side { position: relative; min-height: 100%; }
    .side__photo { position: absolute; inset: 0; border-radius: 0; }
    .side::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 45%, rgba(8, 40, 20, .7)); pointer-events: none; }
    .side__text { position: absolute; left: 22px; right: 22px; bottom: 22px; z-index: 1; color: #fff; }
    .side__text p { margin: 0 0 6px; font-size: .82rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; opacity: .9; }
    .side__text b { font: 600 1.5rem/1.15 var(--display); }
    .main { position: relative; overflow: auto; padding: 30px 28px 24px; background: linear-gradient(180deg, #EEF8E6 0%, #fff 34%); }
    .x { position: absolute; top: 14px; right: 14px; z-index: 1; display: grid; place-items: center; width: 42px; height: 42px; border: 0; border-radius: 50%; background: #fff; color: var(--laguna); box-shadow: var(--shadow); }
    h2 { margin-top: 18px; font-size: 1.9rem; }
    .sub { margin-top: 6px; color: var(--muted); }
    .tabs { position: relative; display: grid; grid-template-columns: 1fr 1fr; margin: 20px 0; padding: 4px; border-radius: 999px; background: var(--rocio); border: 1px solid var(--line); }
    .tabs button { position: relative; z-index: 1; min-height: 44px; border: 0; background: none; border-radius: 999px; font: 600 .95rem var(--display); color: var(--muted); transition: color .25s; }
    .tabs button.on { color: #fff; }
    .tabs__pill { position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc(50% - 4px); border-radius: 999px; background: var(--hoja-ink); transition: transform .35s var(--ease); }
    .tabs__pill.right { transform: translateX(100%); }
    .form { display: grid; gap: 14px; }
    .switch { text-align: center; font-size: .9rem; color: var(--muted); }
    .switch button { border: 0; background: none; padding: 4px; color: var(--agua-ink); font-weight: 700; text-decoration: underline; }
    .note { display: flex; gap: 8px; margin-top: 16px; font-size: .82rem; color: var(--muted); }
    .note i { margin-top: 4px; color: var(--agua); }
    @keyframes pop { from { opacity: 0; transform: translateY(14px) scale(.97); } }
    @keyframes fade { from { opacity: 0; } }
    @media (max-width: 680px) {
      .box { grid-template-columns: 1fr; overflow: auto; }
      .side { min-height: 150px; }
      .side__text b { font-size: 1.1rem; }
      .side__text p { display: none; }
      .main { overflow: visible; }
    }
  `],
})
export class AccessModalComponent implements AfterViewInit {
  protected readonly ui = inject(UiService);
  private readonly account = inject(AccountService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly mode = signal<AccessMode>(this.ui.access() ?? 'login');
  protected readonly error = signal('');

  protected readonly loginForm = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
  protected readonly registerForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^9\d{8}$/)]],
  });

  constructor() {
    this.ui.lockScroll(true);
  }

  ngAfterViewInit(): void {
    this.focusFirst();
  }

  protected setMode(mode: AccessMode): void {
    this.mode.set(mode);
    this.error.set('');
    setTimeout(() => this.focusFirst());
  }

  protected login(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.error.set('Escribe un correo válido.');
      return;
    }
    const message = this.account.login(this.loginForm.getRawValue().email);
    if (message) return this.error.set(message);
    this.ui.notify(`Hola, ${this.account.firstName()}`);
    this.close();
  }

  protected register(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.error.set('Revisa tus datos: nombre, correo y un celular de 9 dígitos que empiece en 9.');
      return;
    }
    const message = this.account.register(this.registerForm.getRawValue());
    if (message) return this.error.set(message);
    this.close();
    this.ui.welcomeName.set(this.account.firstName());
  }

  @HostListener('document:keydown.escape')
  protected close(): void {
    this.ui.lockScroll(false);
    this.ui.access.set(null);
  }

  private focusFirst(): void {
    this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus();
  }
}
