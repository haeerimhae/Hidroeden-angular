import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AccountService } from '../../core/account.service';
import { CartService } from '../../core/cart.service';
import { soles } from '../../core/catalog.service';
import { Order, PaymentMethod, Receipt } from '../../core/models';
import { UiService } from '../../core/ui.service';
import { whatsappUrl } from '../../core/whatsapp';
import { PAYMENT } from '../../data/site.data';

/* fecha de hoy en Lima (sin toISOString, que usa UTC) */
function todayLima(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    @if (done(); as order) {
      <!-- solicitud realizada -->
      <section class="wrap success">
        <span class="success__check" aria-hidden="true"><i class="fa-solid fa-check"></i></span>
        <h1>Solicitud realizada con éxito</h1>
        <p class="success__order">N.º de orden <b>{{ order.code }}</b>
          <button type="button" class="mini-copy" (click)="copy(order.code, 'orden')" [attr.aria-label]="'Copiar número de orden ' + order.code">
            <i class="fa-regular" [class.fa-copy]="copied() !== 'orden'" [class.fa-circle-check]="copied() === 'orden'"></i>
          </button>
        </p>

        <div class="remind">
          <p class="remind__title">Recuerda enviar tu constancia de pago al siguiente número:</p>
          <p class="remind__phone"><i class="fa-brands fa-whatsapp"></i> {{ payment.proofPhone }}</p>
          <p class="remind__small">Validaremos tu pago cuando recibamos tu constancia.</p>
          <div class="remind__actions">
            <a class="btn btn-wsp" [href]="proofLink()" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> Enviar constancia por WhatsApp</a>
            <button type="button" class="btn btn-line" (click)="copy(payment.proofPhone.replace(' ', '').replace(' ', ''), 'numero')">
              <i class="fa-regular fa-copy"></i> {{ copied() === 'numero' ? 'Número copiado' : 'Copiar número' }}
            </button>
          </div>
        </div>

        <dl class="recap">
          <div><dt>Pagaste con</dt><dd><span class="pill pill--{{ order.payment }}">{{ methods[order.payment!].label }}</span></dd></div>
          <div><dt>Monto</dt><dd>{{ money(order.total) }}</dd></div>
          <div><dt>Entrega</dt><dd>{{ niceDate(order.deliveryDate) }}, {{ order.deliveryTime }}</dd></div>
          <div><dt>Productos</dt><dd>@for (item of order.items; track $index) { {{ item.quantity }} × {{ item.name }} }</dd></div>
        </dl>

        <div class="success__links">
          @if (account.isLogged()) { <a class="btn btn-line" routerLink="/mi-cuenta">Ver mis pedidos</a> }
          <a class="btn btn-line" routerLink="/">Volver al inicio</a>
        </div>
      </section>
    } @else {
      <section class="page-head wrap">
        <a class="back" routerLink="/carrito"><i class="fa-solid fa-arrow-left"></i> Volver al carrito</a>
        <h1>Finalizar <em class="accent">compra</em></h1>
        <p class="lead">Completa tus datos, paga con Yape o Plin y envíanos tu constancia por WhatsApp.</p>
      </section>

      @if (!cart.items().length) {
        <section class="wrap empty card">
          <h2>Tu carrito está vacío</h2>
          <p>Agrega lechugas para hacer tu pedido.</p>
          <a class="btn btn-primary" routerLink="/productos">Ver productos</a>
        </section>
      } @else {
        <section class="wrap layout">
          <form class="form card" [formGroup]="form" (ngSubmit)="finish()" novalidate>
            @if (!account.isLogged()) {
              <p class="login-hint"><i class="fa-regular fa-user"></i> ¿Ya tienes cuenta? <button type="button" (click)="ui.access.set('login')">Inicia sesión</button> y llenamos tus datos.</p>
            }
            <fieldset>
              <legend><span>1</span> Tus datos</legend>
              <label class="field"><span>Nombre y apellido</span><input class="input" formControlName="name" autocomplete="name"></label>
              <label class="field"><span>Celular / WhatsApp</span><input class="input" type="tel" inputmode="numeric" maxlength="9" formControlName="phone" autocomplete="tel" placeholder="9XX XXX XXX"></label>
            </fieldset>

            <fieldset>
              <legend><span>2</span> Entrega</legend>
              <label class="field"><span>Dirección o indicación de entrega</span><input class="input" formControlName="address" autocomplete="street-address" placeholder="Ej.: Jr. ..., frente a la plaza"></label>
              <div class="two">
                <label class="field"><span>Fecha</span><input class="input" type="date" formControlName="date" [min]="today"></label>
                <div class="field">
                  <span id="hora-label">Hora aproximada</span>
                  <div class="time" role="group" aria-labelledby="hora-label">
                    <select class="input" formControlName="hour" aria-label="Hora">@for (h of hours; track h) { <option [value]="h">{{ h }}</option> }</select>
                    <select class="input" formControlName="minute" aria-label="Minutos">@for (m of minutes; track m) { <option [value]="m">{{ m }}</option> }</select>
                    <select class="input" formControlName="period" aria-label="AM o PM"><option value="AM">AM</option><option value="PM">PM</option></select>
                  </div>
                </div>
              </div>
              <label class="field"><span>Nota para el pedido <small>(opcional)</small></span><textarea class="input" rows="2" formControlName="note" placeholder="Ej.: llamar al llegar"></textarea></label>
            </fieldset>

            <fieldset>
              <legend><span>3</span> Comprobante</legend>
              <div class="choices choices--3" role="radiogroup" aria-label="Comprobante">
                @for (option of receipts; track option.value) {
                  <label class="choice" [class.on]="form.controls.receipt.value === option.value">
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
            </fieldset>

            <fieldset>
              <legend><span>4</span> Método de pago</legend>
              <div class="choices choices--pay" role="radiogroup" aria-label="Método de pago">
                @for (key of methodKeys; track key) {
                  <label class="pay pay--{{ key }}" [class.on]="method() === key">
                    <input type="radio" formControlName="payment" [value]="key">
                    <span class="pay__mark">{{ methods[key].label }}</span>
                    <span class="pay__txt">Paga con QR o al número</span>
                    <i class="fa-solid fa-circle-check pay__ok" aria-hidden="true"></i>
                  </label>
                }
              </div>

              @if (method(); as m) {
                <div class="qr qr--{{ m }}">
                  <div class="qr__card">
                    <p class="qr__brand">HidroEden · {{ methods[m].label }}</p>
                    @if (!qrMissing()[m]) {
                      <img class="qr__img" [src]="methods[m].qr" [alt]="'QR de ' + methods[m].label + ' de HidroEden'" (error)="markMissing(m)">
                    } @else {
                      <div class="qr__slot" role="img" [attr.aria-label]="'Aquí va el QR oficial de ' + methods[m].label">
                        <i class="fa-solid fa-qrcode"></i>
                        <span>Aquí va el QR oficial de {{ methods[m].label }}</span>
                      </div>
                    }
                    <p class="qr__holder">{{ payment.holder }}</p>
                  </div>
                  <div class="qr__data">
                    <p class="qr__amount"><span>Monto a pagar</span><b>{{ money(cart.subtotal()) }}</b></p>
                    <div class="qr__row">
                      <span><small>Número {{ methods[m].label }}</small><b>{{ methods[m].number }}</b></span>
                      <button type="button" class="btn btn-line btn-sm" (click)="copy(methods[m].number.split(' ').join(''), 'pago')">
                        <i class="fa-regular fa-copy"></i> {{ copied() === 'pago' ? 'Copiado' : 'Copiar' }}
                      </button>
                    </div>
                    <div class="qr__row"><span><small>A nombre de</small><b>{{ payment.holder }}</b></span></div>
                    <ol class="qr__steps">
                      <li>Abre {{ methods[m].app }} y escanea el QR, o paga al número.</li>
                      <li>Paga <b>{{ money(cart.subtotal()) }}</b>.</li>
                      <li>Guarda la captura de tu constancia y toca <b>Finalizar compra</b>.</li>
                    </ol>
                  </div>
                </div>
              }
            </fieldset>

            @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
            <button class="btn btn-primary btn-block finish" type="submit"><i class="fa-solid fa-lock"></i> Finalizar compra</button>
            <p class="fine">El envío, si aplica, lo coordinamos contigo por WhatsApp.</p>
          </form>

          <aside class="summary card">
            <h2>Tu pedido</h2>
            <ul>@for (item of cart.items(); track item.slug) { <li><span>{{ item.quantity }} × {{ item.product.name }}</span><b>{{ money(item.total) }}</b></li> }</ul>
            <div class="row"><span>Envío</span><span>Por coordinar</span></div>
            <div class="row row--total"><span>Total a pagar</span><b>{{ money(cart.subtotal()) }}</b></div>
            <p class="accepts">Aceptamos <span class="pill pill--yape">Yape</span> <span class="pill pill--plin">Plin</span></p>
          </aside>
        </section>
      }
    }
  `,
  styles: [`
    .back { display: inline-flex; gap: 8px; align-items: center; margin-bottom: 12px; font-weight: 700; text-decoration: none; }
    .layout { display: grid; grid-template-columns: 1fr 340px; gap: 28px; align-items: start; padding-block: 16px 96px; }
    .form { display: grid; gap: 26px; padding: clamp(20px, 4vw, 32px); }
    .login-hint { padding: 12px 16px; border-radius: 14px; background: var(--rocio); color: var(--muted); }
    .login-hint button { border: 0; background: none; padding: 0; color: var(--agua-ink); font-weight: 700; text-decoration: underline; }
    fieldset { display: grid; gap: 14px; margin: 0; padding: 0; border: 0; min-width: 0; }
    legend { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; font: 600 1.2rem var(--display); color: var(--laguna); }
    legend span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--laguna); color: #fff; font-size: .9rem; }
    .two { display: grid; grid-template-columns: 1fr 1.2fr; gap: 14px; }
    .time { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    textarea.input { resize: vertical; }
    .choices { display: grid; gap: 10px; }
    .choices--3 { grid-template-columns: repeat(3, 1fr); }
    .choices--pay { grid-template-columns: 1fr 1fr; }
    .choice, .pay { position: relative; cursor: pointer; border: 1.5px solid var(--line); background: #fff; transition: border-color .2s, background .2s, transform .15s, box-shadow .2s; }
    .choice input, .pay input { position: absolute; opacity: 0; pointer-events: none; }
    .choice:has(input:focus-visible), .pay:has(input:focus-visible) { outline: 3px solid var(--agua); outline-offset: 2px; }
    .choice { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 8px; border-radius: 16px; font-weight: 700; color: var(--muted); text-align: center; }
    .choice.on { border-color: var(--laguna); background: var(--rocio); color: var(--laguna); }
    .pay { display: grid; gap: 4px; padding: 16px 18px; border-radius: 20px; }
    .pay:hover { transform: translateY(-2px); }
    .pay__mark { justify-self: start; padding: 6px 14px; border-radius: 10px; color: #fff; font: 700 1.15rem var(--display); letter-spacing: -.01em; }
    .pay--yape .pay__mark { background: #742284; }
    .pay--plin .pay__mark { background: #00A7B5; }
    .pay__txt { color: var(--muted); font-size: .9rem; }
    .pay__ok { position: absolute; top: 14px; right: 14px; font-size: 1.3rem; opacity: 0; transform: scale(.5); transition: opacity .2s, transform .25s var(--ease); }
    .pay.on { box-shadow: var(--shadow); }
    .pay--yape.on { border-color: #742284; background: #F7F0FA; }
    .pay--plin.on { border-color: #00A7B5; background: #EEFAFB; }
    .pay--yape .pay__ok { color: #742284; }
    .pay--plin .pay__ok { color: #00838F; }
    .pay.on .pay__ok { opacity: 1; transform: none; }

    .qr { display: grid; grid-template-columns: 220px 1fr; gap: 22px; align-items: center; padding: 18px; border-radius: 22px; animation: rise .35s var(--ease); }
    .qr--yape { background: #F7F0FA; }
    .qr--plin { background: #EEFAFB; }
    .qr__card { overflow: hidden; border-radius: 18px; background: #fff; box-shadow: var(--shadow); text-align: center; }
    .qr__brand { padding: 10px; color: #fff; font: 700 .9rem var(--display); }
    .qr--yape .qr__brand { background: #742284; }
    .qr--plin .qr__brand { background: #00A7B5; }
    .qr__img { width: 100%; aspect-ratio: 1; object-fit: contain; padding: 12px; }
    .qr__slot { display: grid; place-items: center; align-content: center; gap: 8px; aspect-ratio: 1; margin: 12px; border: 2px dashed var(--line); border-radius: 14px; color: var(--muted); font-size: .85rem; padding: 12px; }
    .qr__slot i { font-size: 3.4rem; color: var(--laguna); opacity: .35; }
    .qr__holder { padding: 0 10px 12px; font-weight: 700; font-size: .85rem; color: var(--ink); text-transform: uppercase; letter-spacing: .02em; }
    .qr__data { display: grid; gap: 12px; }
    .qr__amount span { display: block; color: var(--muted); font-size: .9rem; }
    .qr__amount b { font: 600 2.2rem/1.1 var(--display); color: var(--laguna); font-variant-numeric: tabular-nums; }
    .qr__row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 14px; background: #fff; }
    .qr__row small { display: block; color: var(--muted); font-size: .8rem; }
    .qr__row b { font: 600 1.1rem var(--display); color: var(--ink); }
    .btn-sm { min-height: 40px; padding: 0 16px; font-size: .9rem; }
    .qr__steps { margin: 0; padding-left: 20px; color: var(--muted); font-size: .92rem; display: grid; gap: 4px; }
    .finish { min-height: 56px; font-size: 1.08rem; }
    .fine { margin-top: -14px; text-align: center; font-size: .85rem; color: var(--muted); }

    .summary { position: sticky; top: 110px; display: grid; gap: 14px; padding: 24px; }
    .summary h2 { font-size: 1.4rem; }
    .summary ul { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
    .summary li, .row { display: flex; justify-content: space-between; gap: 12px; color: var(--muted); }
    .summary li b { color: var(--ink); }
    .row--total { padding-top: 14px; border-top: 1px dashed var(--line); font-weight: 700; color: var(--ink); }
    .row--total b { font: 600 1.6rem var(--display); color: var(--laguna); }
    .accepts { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: .9rem; }
    .pill { display: inline-block; padding: 3px 10px; border-radius: 8px; color: #fff; font: 700 .85rem var(--display); }
    .pill--yape { background: #742284; }
    .pill--plin { background: #00A7B5; }
    .empty { display: grid; justify-items: center; gap: 10px; max-width: 560px; margin-block: 16px 96px; padding: 40px 24px; text-align: center; }

    .success { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; max-width: 720px; padding-block: clamp(40px, 7vw, 72px) 96px; text-align: center; }
    .success__check { display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; background: var(--hoja); color: #fff; font-size: 2.2rem; box-shadow: 0 0 0 10px var(--hoja-soft); animation: pop .5s var(--ease); }
    .success h1 { margin-top: 24px; font-size: clamp(2rem, 5vw, 3rem); }
    .success__order { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 8px; margin-top: 10px; font-size: 1.1rem; color: var(--muted); }
    .success__order b { font: 600 1.35rem var(--display); color: var(--laguna); letter-spacing: .02em; }
    .mini-copy { display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 50%; background: var(--rocio); color: var(--laguna); }
    .remind { width: 100%; margin-top: 30px; padding: clamp(24px, 4vw, 36px); border-radius: 28px; background: var(--laguna); color: #fff; box-shadow: var(--shadow-lg); }
    .remind__title { font: 600 clamp(1.3rem, 3.4vw, 1.8rem)/1.25 var(--display); }
    .remind__phone { display: flex; justify-content: center; align-items: center; gap: 12px; margin-top: 12px; font: 700 clamp(2.2rem, 7vw, 3.4rem)/1 var(--display); letter-spacing: .02em; color: #A9E27E; }
    .remind__phone i { color: #fff; font-size: .7em; }
    .remind__small { margin-top: 14px; color: #CFE7F2; font-size: .98rem; }
    .remind .btn { white-space: normal; text-align: center; line-height: 1.2; padding-block: 10px; }
    .remind__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 22px; }
    .remind .btn-line { background: transparent; color: #fff; border-color: rgba(255, 255, 255, .6); }
    .remind .btn-line:hover { background: rgba(255, 255, 255, .1); }
    .recap { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; width: 100%; margin: 24px 0 0; text-align: left; }
    .recap div { padding: 14px 16px; border-radius: 16px; background: #fff; border: 1px solid var(--line); }
    .recap dt { color: var(--muted); font-size: .85rem; }
    .recap dd { margin: 4px 0 0; font-weight: 700; color: var(--ink); }
    .success__links { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 24px; }
    @keyframes rise { from { opacity: 0; transform: translateY(8px); } }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } 70% { transform: scale(1.08); } }

    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .summary { position: static; order: -1; } }
    @media (max-width: 640px) { .qr { grid-template-columns: 1fr; } .qr__card { width: min(240px, 100%); margin-inline: auto; } }
    @media (max-width: 560px) { .two, .choices--3, .recap { grid-template-columns: 1fr; } }
  `],
})
export class CheckoutComponent {
  protected readonly cart = inject(CartService);
  protected readonly account = inject(AccountService);
  protected readonly ui = inject(UiService);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly money = (value: number) => soles.format(value);
  protected readonly payment = PAYMENT;
  protected readonly methods = PAYMENT.methods;
  protected readonly methodKeys: PaymentMethod[] = ['yape', 'plin'];
  protected readonly today = todayLima();
  protected readonly hours = ['7', '8', '9', '10', '11', '12', '1', '2', '3', '4', '5', '6'];
  protected readonly minutes = ['00', '15', '30', '45'];
  protected readonly receipts: { value: Receipt; label: string; icon: string }[] = [
    { value: 'ninguno', label: 'Sin comprobante', icon: 'fa-ban' },
    { value: 'boleta', label: 'Boleta', icon: 'fa-receipt' },
    { value: 'factura', label: 'Factura', icon: 'fa-file-invoice' },
  ];
  protected readonly error = signal('');
  protected readonly copied = signal<'orden' | 'numero' | 'pago' | null>(null);
  protected readonly qrMissing = signal<Record<string, boolean>>({});
  protected readonly done = signal<Order | null>(null);
  protected readonly proofLink = computed(() => (this.done() ? whatsappUrl(this.message(this.done()!)) : ''));

  protected readonly form = this.fb.group({
    name: [this.account.user()?.name ?? '', [Validators.required, Validators.minLength(3)]],
    phone: [this.account.user()?.phone ?? '', [Validators.required, Validators.pattern(/^9\d{8}$/)]],
    address: [this.account.user()?.address ?? '', [Validators.required, Validators.minLength(5)]],
    date: [this.today, [Validators.required, (c: AbstractControl): ValidationErrors | null => (c.value && c.value < this.today ? { past: true } : null)]],
    hour: ['10'],
    minute: ['00'],
    period: ['AM'],
    note: [''],
    receipt: ['ninguno' as Receipt],
    receiptId: [''],
    payment: ['' as PaymentMethod | ''],
  });
  private readonly paymentValue = signal<PaymentMethod | ''>('');
  protected readonly method = computed(() => this.paymentValue() || null);
  private copyTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.form.controls.payment.valueChanges.subscribe((value) => this.paymentValue.set(value));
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

  protected niceDate(value: string): string {
    const [y, m, d] = value.split('-');
    return `${d}/${m}/${y}`;
  }

  protected markMissing(method: PaymentMethod): void {
    this.qrMissing.update((state) => ({ ...state, [method]: true }));
  }

  protected async copy(text: string, what: 'orden' | 'numero' | 'pago'): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(what);
      clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => this.copied.set(null), 2000);
    } catch {
      this.ui.notify('No se pudo copiar, anótalo por favor');
    }
  }

  /* guarda la orden y muestra la pantalla de éxito ✿ */
  protected finish(): void {
    const value = this.form.getRawValue();
    const idOk = value.receipt === 'ninguno' || (value.receipt === 'boleta' ? /^\d{8}$/ : /^\d{11}$/).test(value.receiptId.trim());
    if (this.form.invalid || !idOk || !value.payment) {
      this.form.markAllAsTouched();
      this.error.set(
        this.form.invalid ? 'Revisa tus datos: nombre, celular de 9 dígitos, dirección y una fecha desde hoy.'
          : !idOk ? (value.receipt === 'factura' ? 'El RUC debe tener 11 dígitos.' : 'El DNI debe tener 8 dígitos.')
            : 'Elige Yape o Plin para pagar.');
      return;
    }
    this.error.set('');
    const order: Order = {
      code: this.account.nextOrderCode(),
      createdAt: new Date().toISOString(),
      customer: { name: value.name.trim(), email: this.account.user()?.email ?? '', phone: value.phone },
      address: value.address.trim(),
      deliveryDate: value.date,
      deliveryTime: `${value.hour}:${value.minute} ${value.period}`,
      receipt: value.receipt,
      receiptId: value.receiptId.trim() || undefined,
      payment: value.payment,
      note: value.note.trim() || undefined,
      items: this.cart.items().map((item) => ({ name: item.product.name, quantity: item.quantity, price: item.product.price })),
      total: this.cart.subtotal(),
    };
    this.account.saveOrder(order);
    const user = this.account.user();
    if (user && !user.address) this.account.update({ ...user, address: order.address });
    this.cart.clear();
    this.done.set(order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private message(order: Order): string {
    const receipt = { ninguno: 'Sin comprobante', boleta: `Boleta (DNI ${order.receiptId})`, factura: `Factura (RUC ${order.receiptId})` }[order.receipt];
    return [
      `Hola HidroEden 🥬, envío la constancia de pago de mi pedido ${order.code}.`,
      '',
      ...order.items.map((item) => `• ${item.quantity} × ${item.name} — ${soles.format(item.price * item.quantity)}`),
      `Total pagado: ${soles.format(order.total)} con ${order.payment ? PAYMENT.methods[order.payment].label : ''}`,
      '',
      `Nombre: ${order.customer.name}`,
      `Celular: ${order.customer.phone}`,
      `Entrega: ${order.address}`,
      `Fecha y hora: ${this.niceDate(order.deliveryDate)}, ${order.deliveryTime}`,
      `Comprobante: ${receipt}`,
      ...(order.note ? [`Nota: ${order.note}`] : []),
      '',
      'Adjunto la captura de mi constancia. ¡Gracias!',
    ].join('\n');
  }
}
