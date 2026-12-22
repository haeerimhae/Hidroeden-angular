import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AccountService } from '../../core/account.service';
import { CartService } from '../../core/cart.service';
import { CatalogService, soles } from '../../core/catalog.service';
import { Order } from '../../core/models';
import { UiService } from '../../core/ui.service';
import { LettuceComponent } from '../../shared/lettuce.component';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [RouterLink, DatePipe, ReactiveFormsModule, LettuceComponent],
  template: `
    <section class="page-head wrap">
      <p class="eyebrow">Mi cuenta</p>
      <h1>{{ account.user() ? 'Hola, ' + account.firstName() : 'Accede a tu cuenta' }}</h1>
    </section>

    @if (account.user(); as user) {
      <section class="wrap grid">
        <aside class="profile card">
          <span class="avatar" aria-hidden="true">{{ user.name.charAt(0).toUpperCase() }}</span>
          @if (!editing()) {
            <b class="name">{{ user.name }}</b>
            <span><i class="fa-regular fa-envelope"></i> {{ user.email }}</span>
            <span><i class="fa-brands fa-whatsapp"></i> {{ user.phone }}</span>
            @if (user.address) { <span><i class="fa-solid fa-location-dot"></i> {{ user.address }}</span> }
            <button type="button" class="edit" aria-label="Editar mis datos" title="Editar mis datos" (click)="startEdit()"><i class="fa-solid fa-pen"></i></button>
            @if (saved()) { <p class="saved" role="status"><i class="fa-solid fa-circle-check"></i> Datos actualizados</p> }
            <button type="button" class="btn btn-line btn-block" (click)="logout()">Cerrar sesión</button>
          } @else {
            <form class="edit-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
              <p class="edit-title"><i class="fa-solid fa-pen"></i> Editar mis datos</p>
              <label class="field"><span>Nombre y apellido</span><input class="input" formControlName="name" autocomplete="name"></label>
              <label class="field"><span>Correo electrónico</span><input class="input" type="email" formControlName="email" autocomplete="email"></label>
              <label class="field"><span>Celular / WhatsApp</span><input class="input" type="tel" inputmode="numeric" maxlength="9" formControlName="phone" autocomplete="tel"></label>
              <label class="field"><span>Dirección de entrega <small>(opcional)</small></span><input class="input" formControlName="address" autocomplete="street-address"></label>
              @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
              <button class="btn btn-primary btn-block" type="submit">Guardar cambios</button>
              <button class="btn btn-line btn-block" type="button" (click)="editing.set(false)">Cancelar</button>
            </form>
          }
        </aside>

        <div>
          <h2>Mis pedidos</h2>
          @for (order of account.myOrders(); track order.code) {
            <article class="order card">
              <header>
                <b>{{ order.code }}</b>
                <span>{{ order.createdAt | date: "d MMM y, h:mm a" }}</span>
                @if (order.payment) {
                  <span class="tag tag--wait"><i class="fa-regular fa-clock"></i> Pago por validar · {{ order.payment === 'yape' ? 'Yape' : 'Plin' }}</span>
                } @else {
                  <span class="tag"><i class="fa-brands fa-whatsapp"></i> Enviado</span>
                }
              </header>
              <ul>@for (item of order.items; track $index) { <li>{{ item.quantity }} × {{ item.name }}</li> }</ul>
              <footer>
                <span><i class="fa-regular fa-calendar"></i> Entrega {{ niceDate(order.deliveryDate) }}, {{ order.deliveryTime }}</span>
                <b>{{ money(order.total) }}</b>
                <button type="button" class="btn btn-line again" (click)="repeat(order)"><i class="fa-solid fa-rotate-right"></i> Repetir pedido</button>
              </footer>
            </article>
          } @empty {
            <div class="empty card">
              <div class="empty__pic"><app-lettuce [seed]="19" /></div>
              <h3>Aún no tienes pedidos</h3>
              <p>Cuando hagas uno, lo verás aquí y podrás repetirlo en un toque.</p>
              <a class="btn btn-primary" routerLink="/productos/lechuga-hidroponica">Hacer mi primer pedido</a>
            </div>
          }
        </div>
      </section>
    } @else {
      <section class="wrap guest card">
        <div class="guest__pic"><app-lettuce [seed]="23" /></div>
        <div>
          <h2>Pide más rápido con tu cuenta</h2>
          <ul>
            <li><i class="fa-solid fa-circle-check"></i> Tus datos se llenan solos al hacer pedido</li>
            <li><i class="fa-solid fa-circle-check"></i> Revisa tus pedidos anteriores</li>
            <li><i class="fa-solid fa-circle-check"></i> Repite un pedido en un toque</li>
          </ul>
          <div class="guest__actions">
            <button type="button" class="btn btn-primary" (click)="ui.access.set('login')">Iniciar sesión</button>
            <button type="button" class="btn btn-line" (click)="ui.access.set('registro')">Crear cuenta</button>
          </div>
        </div>
      </section>
    }
  `,
  styles: [`
    .grid { display: grid; grid-template-columns: 340px 1fr; gap: 28px; align-items: start; padding-block: 16px 96px; }
    .profile { display: grid; justify-items: center; gap: 6px; padding: 28px; text-align: center; }
    .profile > span { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: .92rem; word-break: break-word; }
    .profile > span i { color: var(--agua-ink); }
    .avatar { display: grid !important; place-items: center; width: 76px; height: 76px; border-radius: 50%; background: linear-gradient(135deg, var(--agua), var(--laguna)); color: #fff !important; font: 600 2rem var(--display) !important; box-shadow: 0 0 0 6px var(--rocio); }
    .name { margin-top: 10px; font: 600 1.4rem var(--display); color: var(--laguna); }
    .edit { display: grid; place-items: center; width: 44px; height: 44px; margin-top: 10px; border-radius: 50%; border: 1.5px solid var(--laguna); background: #fff; color: var(--laguna); transition: background .2s, color .2s, transform .15s; }
    .edit:hover { background: var(--laguna); color: #fff; transform: rotate(-12deg); }
    .saved { display: flex; align-items: center; gap: 6px; font-size: .88rem; font-weight: 700; color: var(--hoja-ink); }
    .profile > .btn { margin-top: 14px; }
    .edit-form { display: grid; gap: 12px; width: 100%; margin-top: 12px; text-align: left; }
    .edit-title { display: flex; justify-content: center; align-items: center; gap: 8px; font-weight: 700; color: var(--laguna); }
    h2 { font-size: 1.8rem; margin-bottom: 16px; }
    .order { padding: 20px; margin-bottom: 14px; }
    .order header, .order footer { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; }
    .order header b { font: 600 1.1rem var(--display); color: var(--laguna); }
    .order header span { color: var(--muted); font-size: .9rem; }
    .tag { margin-left: auto; padding: 4px 12px; border-radius: 999px; background: #E6F8EC; color: #146C36 !important; font-weight: 700; }
    .tag--wait { background: #FFF4D6; color: #7A5600 !important; }
    .order ul { margin: 12px 0; padding-left: 18px; color: var(--ink); }
    .order footer { padding-top: 12px; border-top: 1px dashed var(--line); color: var(--muted); font-size: .9rem; }
    .order footer b { font: 600 1.2rem var(--display); color: var(--laguna); }
    .again { min-height: 42px; margin-left: auto; padding: 0 16px; font-size: .9rem; }
    .empty { display: grid; justify-items: center; gap: 8px; padding: 36px 24px; text-align: center; }
    .empty__pic { width: 110px; }
    .empty p { color: var(--muted); margin-bottom: 8px; }
    .guest { display: grid; grid-template-columns: 220px 1fr; gap: 32px; align-items: center; margin-block: 16px 96px; padding: clamp(24px, 4vw, 44px); }
    .guest ul { display: grid; gap: 10px; margin: 8px 0 22px; padding: 0; list-style: none; color: var(--laguna); font-weight: 600; }
    .guest li i { margin-right: 8px; color: var(--hoja-ink); }
    .guest__actions { display: flex; flex-wrap: wrap; gap: 10px; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .guest { grid-template-columns: 1fr; } .guest__pic { width: 150px; } .again { margin-left: 0; width: 100%; } }
  `],
})
export class AccountComponent {
  protected readonly account = inject(AccountService);
  protected readonly ui = inject(UiService);
  private readonly cart = inject(CartService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly money = (value: number) => soles.format(value);
  protected readonly editing = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^9\d{8}$/)]],
    address: [''],
  });

  protected niceDate(value: string): string {
    const [y, m, d] = value.split('-');
    return `${d}/${m}/${y}`;
  }

  protected startEdit(): void {
    const user = this.account.user();
    if (!user) return;
    this.form.reset({ name: user.name, email: user.email, phone: user.phone, address: user.address ?? '' });
    this.error.set('');
    this.editing.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa tus datos: nombre, correo y un celular de 9 dígitos que empiece en 9.');
      return;
    }
    const value = this.form.getRawValue();
    const message = this.account.update({ ...value, address: value.address.trim() || undefined });
    if (message) return this.error.set(message);
    this.editing.set(false);
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2600);
  }

  /* vuelve a poner en el carrito lo que pidió antes */
  protected repeat(order: Order): void {
    for (const item of order.items) {
      const product = this.catalog.products().find((p) => p.name === item.name);
      if (product) this.cart.add(product.slug, item.quantity);
    }
    void this.router.navigateByUrl('/carrito');
  }

  protected logout(): void {
    this.account.logout();
    this.ui.notify('Cerraste sesión');
  }
}
