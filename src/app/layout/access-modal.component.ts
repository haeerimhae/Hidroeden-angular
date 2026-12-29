import { AfterViewInit, Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AccountService } from '../core/account.service';
import { AccessMode, UiService } from '../core/ui.service';
import { LogoComponent } from '../shared/logo.component';

/* ventanita para iniciar sesión o crear cuenta */
@Component({
  selector: 'app-access-modal',
  standalone: true,
  imports: [ReactiveFormsModule, LogoComponent],
  template: `
    <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="acceso-titulo">
      <div class="bg" (click)="close()"></div>
      <div class="box">
        <svg class="sprouts" viewBox="0 0 150 70" aria-hidden="true">
          @for (x of [28, 75, 122]; track x; let i = $index) {
            <g [attr.transform]="'translate(' + x + ' 58)'">
              <g class="sp" [style.--i]="i">
                <path d="M0 0 C0 -8 1 -18 0 -26" fill="none" stroke="#5DA832" stroke-width="2.4" stroke-linecap="round" />
                <path d="M0 -20 C-6 -32 -19 -34 -24 -28 C-18 -19 -7 -17 0 -20Z" fill="#7CCB4A" />
                <path d="M0 -24 C6 -37 19 -39 24 -33 C18 -24 7 -22 0 -24Z" fill="#9BDB68" />
              </g>
            </g>
          }
          <rect x="4" y="56" width="142" height="12" rx="6" fill="#fff" stroke="#CFE3CC" />
          <rect class="film" x="12" y="61" width="126" height="3" rx="1.5" fill="#3FBF98" />
        </svg>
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
  `,
  styles: [`
    .overlay { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: 16px; }
    .bg { position: absolute; inset: 0; background: rgba(22, 60, 30, .5); backdrop-filter: blur(8px); animation: fade .25s; }
    .box {
      position: relative; overflow: hidden auto; width: min(440px, 100%); max-height: calc(100dvh - 32px);
      padding: 30px 28px 24px; border-radius: 28px;
      background: linear-gradient(180deg, #EAF7DE 0%, #fff 38%); box-shadow: 0 40px 80px -30px rgba(22, 60, 30, .6);
      animation: pop .35s var(--ease);
    }
    /* mini canal hidropónico: los brotes salen al abrir y el agua corre debajo */
    .sprouts { position: absolute; right: 62px; top: 12px; width: 132px; pointer-events: none; }
    .sp { transform-box: fill-box; transform-origin: 50% 100%; transform: scale(0); animation: sprout .7s var(--ease) calc(.25s + var(--i) * .14s) forwards, sway 3.6s ease-in-out calc(1s + var(--i) * .3s) infinite alternate; }
    .film { stroke-dasharray: 8 6; stroke: #fff; stroke-width: 1; animation: flow 1.2s linear infinite; }
    @keyframes sprout { to { transform: scale(1); } }
    @keyframes sway { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
    @keyframes flow { to { stroke-dashoffset: -14; } }
    @media (prefers-reduced-motion: reduce) { .sp { animation: none; transform: none; } .film { animation: none; } }
    .x { position: absolute; top: 14px; right: 14px; z-index: 1; display: grid; place-items: center; width: 42px; height: 42px; border: 0; border-radius: 50%; background: #fff; color: var(--laguna); box-shadow: var(--shadow); }
    h2 { margin-top: 18px; font-size: 1.9rem; }
    .sub { margin-top: 6px; color: var(--muted); }
    .tabs { position: relative; display: grid; grid-template-columns: 1fr 1fr; margin: 20px 0; padding: 4px; border-radius: 999px; background: var(--rocio); border: 1px solid var(--line); }
    .tabs button { position: relative; z-index: 1; min-height: 44px; border: 0; background: none; border-radius: 999px; font: 600 .95rem var(--display); color: var(--muted); transition: color .25s; }
    .tabs button.on { color: #fff; }
    .tabs__pill { position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc(50% - 4px); border-radius: 999px; background: var(--laguna); transition: transform .35s var(--ease); }
    .tabs__pill.right { transform: translateX(100%); }
    .form { display: grid; gap: 14px; }
    .switch { text-align: center; font-size: .9rem; color: var(--muted); }
    .switch button { border: 0; background: none; padding: 4px; color: var(--agua-ink); font-weight: 700; text-decoration: underline; }
    .note { display: flex; gap: 8px; margin-top: 16px; font-size: .82rem; color: var(--muted); }
    .note i { margin-top: 4px; color: var(--hoja-ink); }
    @keyframes pop { from { opacity: 0; transform: translateY(14px) scale(.97); } }
    @keyframes fade { from { opacity: 0; } }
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
    this.close();
    this.ui.welcomeMode.set('login');
    this.ui.welcomeName.set(this.account.firstName());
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
    this.ui.welcomeMode.set('register');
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
