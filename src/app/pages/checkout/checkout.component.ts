import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../core/account.service';
import { CartService } from '../../core/cart.service';
import { soles } from '../../core/catalog.service';
import { Order, Receipt } from '../../core/models';
import { UiService } from '../../core/ui.service';
import { whatsappUrl } from '../../core/whatsapp';
import { LettuceComponent } from '../../shared/lettuce.component';

/* fecha de hoy en Lima (sin toISOString, que usa UTC) */
function todayLima(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LettuceComponent],
  template: `
    <section class="page-head wrap">
      <a class="back" routerLink="/carrito"><i class="fa-solid fa-arrow-left"></i> Volver al carrito</a>
      <h1>Hacer <em class="accent">pedido</em></h1>
      <p class="lead">Completa tus datos y envíanos el pedido por WhatsApp. Ahí coordinamos la entrega, el envío y el pago con Yape.</p>
    </section>

    @if (sent(); as order) {
      <section class="wrap done card">
        <div class="done__pic"><app-lettuce [seed]="23" /></div>
        <p class="eyebrow">Pedido {{ order.code }}</p>
        <h2>¡Gracias, {{ order.customer.name.split(' ')[0] }}!</h2>
        <p>Abrimos WhatsApp con tu pedido. Si no se abrió, toca el botón y envíalo desde ahí.</p>
        <div class="done__actions">
          <a class="btn btn-wsp" [href]="sentLink()" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> Abrir WhatsApp</a>
          <a class="btn btn-line" routerLink="/">Volver al inicio</a>
        </div>
      </section>
    } @else if (!cart.items().length) {
      <section class="wrap done card">
        <h2>Tu carrito está vacío</h2>
        <p>Agrega lechugas para hacer tu pedido.</p>
        <div class="done__actions"><a class="btn btn-primary" routerLink="/productos">Ver productos</a></div>
      </section>
    } @else {
      <section class="wrap layout">
        <form class="form card" [formGroup]="form" (ngSubmit)="send()" novalidate>
          @if (!account.isLogged()) {
            <p class="login-hint"><i class="fa-regular fa-user"></i> ¿Ya tienes cuenta? <button type="button" (click)="ui.access.set('login')">Inicia sesión</button> y llenamos tus datos.</p>
          }
          <fieldset>
            <legend><span>1</span> Tus datos</legend>
            <label class="field">
              <span>Nombre y apellido</span>
              <input class="input" formControlName="name" autocomplete="name">
            </label>
            <label class="field">
              <span>Celular / WhatsApp</span>
              <input class="input" type="tel" inputmode="numeric" maxlength="9" formControlName="phone" autocomplete="tel" placeholder="9XX XXX XXX">
            </label>
          </fieldset>

          <fieldset>
            <legend><span>2</span> Entrega</legend>
            <label class="field">
              <span>Dirección o indicación de entrega</span>
              <input class="input" formControlName="address" autocomplete="street-address" placeholder="Ej.: Jr. ..., frente a la plaza">
            </label>
            <div class="two">
              <label class="field">
                <span>Fecha</span>
                <input class="input" type="date" formControlName="date" [min]="today">
              </label>
              <div class="field">
                <span id="hora-label">Hora aproximada</span>
                <div class="time" role="group" aria-labelledby="hora-label">
                  <select class="input" formControlName="hour" aria-label="Hora">
                    @for (h of hours; track h) { <option [value]="h">{{ h }}</option> }
                  </select>
                  <select class="input" formControlName="minute" aria-label="Minutos">
                    @for (m of minutes; track m) { <option [value]="m">{{ m }}</option> }
                  </select>
                  <select class="input" formControlName="period" aria-label="AM o PM">
                    <option value="AM">AM</option><option value="PM">PM</option>
                  </select>
                </div>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend><span>3</span> Comprobante</legend>
            <div class="receipts" role="radiogroup" aria-label="Comprobante">
              @for (option of receipts; track option.value) {
                <label class="receipt" [class.on]="form.controls.receipt.value === option.value">
                  <input type="radio" formControlName="receipt" [value]="option.value">
                  <i class="fa-solid {{ option.icon }}"></i> {{ option.label }}
                </label>
              }
            </div>
            @if (form.controls.receipt.value !== 'ninguno') {
              <label class="field">
                <span>{{ form.controls.receipt.value === 'factura' ? 'RUC (11 dígitos)' : 'DNI (8 dígitos)' }}</span>
                <input class="input" inputmode="numeric" [attr.maxlength]="form.controls.receipt.value === 'factura' ? 11 : 8" formControlName="receiptId">
              </label>
            }
            <label class="field">
              <span>Nota para el pedido <small>(opcional)</small></span>
              <textarea class="input" rows="3" formControlName="note" placeholder="Ej.: llamar al llegar"></textarea>
            </label>
          </fieldset>

          @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
          <div class="actions">
            <button class="btn btn-wsp btn-block" type="submit"><i class="fa-brands fa-whatsapp"></i> Pedir por WhatsApp</button>
            <button class="btn btn-line btn-block" type="button" (click)="copy()"><i class="fa-regular fa-copy"></i> {{ copied() ? 'Resumen copiado' : 'Copiar resumen' }}</button>
          </div>
        </form>

        <aside class="summary card">
          <h2>Tu pedido</h2>
          <ul>
            @for (item of cart.items(); track item.slug) {
              <li><span>{{ item.quantity }} × {{ item.product.name }}</span><b>{{ money(item.total) }}</b></li>
            }
          </ul>
          <div class="row"><span>Envío</span><span>Por coordinar</span></div>
          <div class="row row--total"><span>Subtotal</span><b>{{ money(cart.subtotal()) }}</b></div>
          <div class="yape">
            <i class="fa-solid fa-mobile-screen"></i>
            <p><b>Pago con Yape</b> Te enviamos el total con envío por WhatsApp antes de pagar.</p>
          </div>
        </aside>
      </section>
    }
  `,
  styles: [`
    .back { display: inline-flex; gap: 8px; align-items: center; margin-bottom: 12px; font-weight: 700; text-decoration: none; }
    .layout { display: grid; grid-template-columns: 1fr 360px; gap: 28px; align-items: start; padding-block: 16px 96px; }
    .form { display: grid; gap: 22px; padding: clamp(20px, 4vw, 32px); }
    .login-hint { padding: 12px 16px; border-radius: 14px; background: var(--rocio); color: var(--muted); }
    .login-hint button { border: 0; background: none; padding: 0; color: var(--agua-ink); font-weight: 700; text-decoration: underline; }
    fieldset { display: grid; gap: 14px; margin: 0; padding: 0; border: 0; }
    legend { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; font: 600 1.2rem var(--display); color: var(--laguna); }
    legend span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--laguna); color: #fff; font-size: .9rem; }
    .two { display: grid; grid-template-columns: 1fr 1.2fr; gap: 14px; }
    .time { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .receipts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .receipt { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 8px; border: 1.5px solid var(--line); border-radius: 16px; background: #fff; font-weight: 700; color: var(--muted); cursor: pointer; transition: border-color .2s, background .2s, color .2s; text-align: center; }
    .receipt input { position: absolute; opacity: 0; pointer-events: none; }
    .receipt.on { border-color: var(--laguna); background: var(--rocio); color: var(--laguna); }
    .receipt:has(input:focus-visible) { outline: 3px solid var(--agua); outline-offset: 2px; }
    textarea.input { resize: vertical; }
    .actions { display: grid; grid-template-columns: 1.4fr 1fr; gap: 10px; }
    .summary { position: sticky; top: 110px; display: grid; gap: 14px; padding: 24px; }
    .summary h2 { font-size: 1.4rem; }
    .summary ul { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
    .summary li, .row { display: flex; justify-content: space-between; gap: 12px; color: var(--muted); }
    .summary li b { color: var(--ink); }
    .row--total { padding-top: 14px; border-top: 1px dashed var(--line); font-weight: 700; color: var(--ink); }
    .row--total b { font: 600 1.6rem var(--display); color: var(--laguna); }
    .yape { display: flex; gap: 12px; padding: 14px; border-radius: 16px; background: #F1ECFA; }
    .yape i { color: #6B2FA3; font-size: 1.3rem; margin-top: 2px; }
    .yape b { display: block; color: #4A1D78; }
    .yape p { font-size: .9rem; color: var(--muted); }
    .done { display: grid; justify-items: center; gap: 10px; max-width: 620px; margin-block: 16px 96px; padding: 40px 24px; text-align: center; }
    .done__pic { width: 140px; }
    .done h2 { font-size: 2rem; }
    .done p { color: var(--muted); }
    .done__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 12px; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .summary { position: static; order: -1; } }
    @media (max-width: 560px) { .two, .actions { grid-template-columns: 1fr; } .receipts { grid-template-columns: 1fr; } }
  `],
})
export class CheckoutComponent {
  protected readonly cart = inject(CartService);
  protected readonly account = inject(AccountService);
  protected readonly ui = inject(UiService);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly money = (value: number) => soles.format(value);
  protected readonly today = todayLima();
  protected readonly hours = ['7', '8', '9', '10', '11', '12', '1', '2', '3', '4', '5', '6'];
  protected readonly minutes = ['00', '15', '30', '45'];
  protected readonly receipts: { value: Receipt; label: string; icon: string }[] = [
    { value: 'ninguno', label: 'Sin comprobante', icon: 'fa-ban' },
    { value: 'boleta', label: 'Boleta', icon: 'fa-receipt' },
    { value: 'factura', label: 'Factura', icon: 'fa-file-invoice' },
  ];
  protected readonly error = signal('');
  protected readonly copied = signal(false);
  protected readonly sent = signal<Order | null>(null);
  protected readonly sentLink = computed(() => (this.sent() ? whatsappUrl(this.message(this.sent()!)) : ''));

  protected readonly form = this.fb.group({
    name: [this.account.user()?.name ?? '', [Validators.required, Validators.minLength(3)]],
    phone: [this.account.user()?.phone ?? '', [Validators.required, Validators.pattern(/^9\d{8}$/)]],
    address: [this.account.user()?.address ?? '', [Validators.required, Validators.minLength(5)]],
    date: [this.today, [Validators.required, (c: AbstractControl): ValidationErrors | null => (c.value && c.value < this.today ? { past: true } : null)]],
    hour: ['10'],
    minute: ['00'],
    period: ['AM'],
    receipt: ['ninguno' as Receipt],
    receiptId: [''],
    note: [''],
  });

  constructor() {
    /* si inicia sesión aquí mismo, llenamos lo que esté vacío */
    effect(() => {
      const user = this.account.user();
      if (!user) return;
      untracked(() => {
        const c = this.form.controls;
        if (!c.name.value) c.name.setValue(user.name);
        if (!c.phone.value) c.phone.setValue(user.phone);
        if (!c.address.value && user.address) c.address.setValue(user.address);
      });
    });
  }

  protected send(): void {
    const order = this.build();
    if (!order) return;
    this.account.saveOrder(order);
    if (this.account.user() && !this.account.user()!.address) this.account.update({ ...this.account.user()!, address: order.address });
    window.open(whatsappUrl(this.message(order)), '_blank', 'noopener');
    this.cart.clear();
    this.sent.set(order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected async copy(): Promise<void> {
    const order = this.build();
    if (!order) return;
    try {
      await navigator.clipboard.writeText(this.message(order));
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2200);
    } catch {
      this.error.set('No pudimos copiar el resumen. Usa el botón de WhatsApp.');
    }
  }

  private build(): Order | null {
    const value = this.form.getRawValue();
    const idOk = value.receipt === 'ninguno' || (value.receipt === 'boleta' ? /^\d{8}$/ : /^\d{11}$/).test(value.receiptId.trim());
    if (this.form.invalid || !idOk) {
      this.form.markAllAsTouched();
      this.error.set(!idOk && this.form.valid
        ? (value.receipt === 'factura' ? 'El RUC debe tener 11 dígitos.' : 'El DNI debe tener 8 dígitos.')
        : 'Revisa tus datos: nombre, celular de 9 dígitos, dirección y una fecha desde hoy.');
      return null;
    }
    this.error.set('');
    const stamp = Date.now().toString(36).toUpperCase().slice(-5);
    return {
      code: `HE-${stamp}`,
      createdAt: new Date().toISOString(),
      customer: { name: value.name.trim(), email: this.account.user()?.email ?? '', phone: value.phone },
      address: value.address.trim(),
      deliveryDate: value.date,
      deliveryTime: `${value.hour}:${value.minute} ${value.period}`,
      receipt: value.receipt,
      receiptId: value.receiptId.trim() || undefined,
      items: this.cart.items().map((item) => ({ name: item.product.name, quantity: item.quantity, price: item.product.price })),
      total: this.cart.subtotal(),
    };
  }

  private message(order: Order): string {
    const [y, m, d] = order.deliveryDate.split('-');
    const receipt = { ninguno: 'Sin comprobante', boleta: `Boleta (DNI ${order.receiptId})`, factura: `Factura (RUC ${order.receiptId})` }[order.receipt];
    const note = this.form.controls.note.value.trim();
    return [
      `Hola HidroEden 🥬, quiero hacer un pedido (${order.code}):`,
      '',
      ...order.items.map((item) => `• ${item.quantity} × ${item.name} — ${soles.format(item.price * item.quantity)}`),
      `Subtotal: ${soles.format(order.total)}`,
      '',
      `Nombre: ${order.customer.name}`,
      `Celular: ${order.customer.phone}`,
      `Entrega: ${order.address}`,
      `Fecha y hora: ${d}/${m}/${y}, ${order.deliveryTime}`,
      `Comprobante: ${receipt}`,
      ...(note ? [`Nota: ${note}`] : []),
      '',
      'Quedo atento(a) al costo de envío para pagar con Yape. ¡Gracias!',
    ].join('\n');
  }
}
