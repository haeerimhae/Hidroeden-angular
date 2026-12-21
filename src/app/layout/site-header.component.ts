import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AccountService } from '../core/account.service';
import { CartService } from '../core/cart.service';
import { UiService } from '../core/ui.service';
import { LogoComponent } from '../shared/logo.component';
import { MiniCartComponent } from './mini-cart.component';

@Component({
  selector: 'app-site-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LogoComponent, MiniCartComponent],
  template: `
    <a class="skip" href="#contenido">Saltar al contenido</a>
    <header class="bar" [class.bar--scrolled]="scrolled()">
      <div class="wrap">
        <nav class="pill glass" aria-label="Principal">
          <a routerLink="/" class="brand" aria-label="HidroEden, inicio"><app-logo /></a>

          <ul class="links">
            @for (item of nav; track item.path) {
              <li><a [routerLink]="item.path" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: item.path === '/' }">{{ item.label }}</a></li>
            }
          </ul>

          <div class="tools">
            <button type="button" class="tool tool--user" (click)="openAccess()" [attr.aria-label]="account.isLogged() ? 'Mi cuenta' : 'Acceder'">
              <i class="fa-regular fa-user"></i>
              <span class="tool__txt">{{ account.isLogged() ? account.firstName() : 'Acceder' }}</span>
            </button>
            <div class="cart-wrap">
              <button type="button" class="tool tool--cart" (click)="toggleCart()" [attr.aria-expanded]="ui.cartOpen()" aria-controls="mini-carrito"
                      [attr.aria-label]="'Carrito, ' + cart.count() + ' productos'">
                <i class="fa-solid fa-basket-shopping"></i>
                @if (cart.count()) { <span class="badge" aria-hidden="true">{{ cart.count() }}</span> }
              </button>
              @if (ui.cartOpen()) { <app-mini-cart /> }
            </div>
            <a class="btn btn-primary cta" routerLink="/productos/lechuga-hidroponica">Hacer pedido</a>
            <button type="button" class="tool burger" (click)="toggleMenu()" [attr.aria-expanded]="ui.menuOpen()" aria-controls="menu-movil" aria-label="Menú">
              <i class="fa-solid" [class.fa-bars]="!ui.menuOpen()" [class.fa-xmark]="ui.menuOpen()"></i>
            </button>
          </div>
        </nav>
      </div>

      @if (ui.menuOpen()) {
        <div class="panel" id="menu-movil">
          <ul>
            @for (item of nav; track item.path) {
              <li><a [routerLink]="item.path" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: item.path === '/' }">{{ item.label }} <i class="fa-solid fa-chevron-right"></i></a></li>
            }
          </ul>
          <button type="button" class="btn btn-line btn-block" (click)="openAccess()">
            <i class="fa-regular fa-user"></i> {{ account.isLogged() ? 'Mi cuenta' : 'Acceder / Crear cuenta' }}
          </button>
          <a class="btn btn-primary btn-block" routerLink="/productos/lechuga-hidroponica">Hacer pedido</a>
        </div>
      }
    </header>
  `,
  styles: [`
    :host { --header: 84px; }
    .skip { position: absolute; left: 12px; top: -60px; z-index: 100; padding: 10px 16px; background: var(--laguna); color: #fff; border-radius: 999px; }
    .skip:focus { top: 12px; }
    .bar { position: sticky; top: 0; z-index: 50; padding-top: 14px; transition: padding .3s var(--ease); }
    .bar--scrolled { padding-top: 8px; }
    .pill {
      display: flex; align-items: center; gap: 16px; min-height: 68px; padding: 8px 10px 8px 22px;
      border-radius: 999px; box-shadow: 0 14px 30px -22px rgba(11, 79, 108, .45);
      transition: box-shadow .3s, background .3s;
    }
    .bar--scrolled .pill { background: rgba(255, 255, 255, .86); box-shadow: 0 18px 36px -20px rgba(11, 79, 108, .45); }
    .brand { text-decoration: none; flex: none; }
    .links { display: flex; gap: 4px; margin: 0 auto; padding: 0; list-style: none; }
    .links a {
      position: relative; display: block; padding: 10px 14px; border-radius: 999px;
      font: 600 .95rem var(--display); color: var(--laguna); text-decoration: none; transition: background .2s;
    }
    .links a:hover { background: rgba(189, 230, 246, .55); }
    .links a.on { background: var(--laguna); color: #fff; }
    .tools { display: flex; align-items: center; gap: 8px; margin-left: auto; }
    .tool {
      position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      min-width: 48px; height: 48px; padding: 0 14px; border: 1px solid var(--line); border-radius: 999px;
      background: #fff; color: var(--laguna); font: 600 .95rem var(--display); transition: background .2s, transform .15s;
    }
    .tool:hover { background: var(--rocio); }
    .tool:active { transform: scale(.95); }
    .tool--cart { width: 48px; padding: 0; }
    .badge {
      position: absolute; top: -4px; right: -4px; display: grid; place-items: center; min-width: 22px; height: 22px; padding: 0 6px;
      border-radius: 999px; background: var(--hoja); color: var(--laguna-deep); font: 700 .75rem var(--display); border: 2px solid #fff;
      animation: pop .3s var(--ease);
    }
    .cart-wrap { position: relative; }
    .cta { min-height: 48px; padding: 0 22px; }
    .burger { display: none; width: 48px; padding: 0; }
    .panel {
      position: absolute; left: var(--gutter); right: var(--gutter); top: calc(100% + 8px);
      display: grid; gap: 10px; padding: 14px; border-radius: var(--radius);
      background: #fff; border: 1px solid var(--line); box-shadow: var(--shadow-lg); animation: pop .25s var(--ease);
    }
    .panel ul { list-style: none; margin: 0 0 6px; padding: 0; }
    .panel li a { display: flex; justify-content: space-between; align-items: center; padding: 14px 12px; border-radius: 14px; font: 600 1.1rem var(--display); color: var(--laguna); text-decoration: none; }
    .panel li a.on { background: var(--rocio); }
    .panel li a i { font-size: .8rem; color: var(--agua-ink); }
    @keyframes pop { from { opacity: 0; transform: translateY(-6px) scale(.97); } }
    @media (max-width: 1020px) { .links a { padding: 10px 10px; } .tool__txt { display: none; } .tool--user { width: 48px; padding: 0; } }
    @media (max-width: 860px) {
      .links, .cta, .tool--user { display: none; }
      .burger { display: inline-flex; }
      .pill { padding-left: 18px; }
    }
    @media (max-width: 380px) { .pill { gap: 8px; padding-left: 14px; } }
  `],
})
export class SiteHeaderComponent {
  protected readonly ui = inject(UiService);
  protected readonly cart = inject(CartService);
  protected readonly account = inject(AccountService);
  protected readonly scrolled = signal(false);
  protected readonly nav = [
    { path: '/', label: 'Inicio' },
    { path: '/productos', label: 'Productos' },
    { path: '/nosotros', label: 'Nosotros' },
    { path: '/contacto', label: 'Contacto' },
  ];
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router);

  constructor() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.toggleMenu(false);
        this.ui.cartOpen.set(false);
      }
    });
  }

  @HostListener('window:scroll')
  protected onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  @HostListener('document:pointerdown', ['$event'])
  protected onPointerDown(event: PointerEvent): void {
    const wrap = this.host.nativeElement.querySelector('.cart-wrap');
    if (this.ui.cartOpen() && wrap && !wrap.contains(event.target as Node)) this.ui.cartOpen.set(false);
  }

  protected toggleCart(): void {
    this.toggleMenu(false);
    this.ui.cartOpen.update((open) => !open);
  }

  protected toggleMenu(open = !this.ui.menuOpen()): void {
    this.ui.menuOpen.set(open);
    this.ui.lockScroll(open);
  }

  /* con sesión va al perfil; sin sesión abre la ventanita de acceso */
  protected openAccess(): void {
    this.toggleMenu(false);
    if (this.account.isLogged()) void this.router.navigateByUrl('/mi-cuenta');
    else this.ui.access.set('login');
  }
}
