import { Injectable, computed, signal } from '@angular/core';
import { Customer, Order } from './models';
import { readStore, writeStore } from './storage';

/* cuentas guardadas en este navegador hasta tener la API */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly accounts = signal<Customer[]>(readStore<Customer[]>('he.accounts', []));
  readonly user = signal<Customer | null>(readStore<Customer | null>('he.user', null));
  readonly orders = signal<Order[]>(readStore<Order[]>('he.orders', []));
  readonly isLogged = computed(() => this.user() !== null);
  readonly firstName = computed(() => this.user()?.name.trim().split(/\s+/)[0] ?? '');
  readonly myOrders = computed(() => this.orders().filter((order) => order.customer.email === this.user()?.email));

  register(customer: Customer): string | null {
    const email = customer.email.trim().toLowerCase();
    if (this.accounts().some((account) => account.email === email)) return 'Ese correo ya tiene una cuenta. Inicia sesión.';
    const account = { ...customer, name: clean(customer.name), email };
    this.accounts.update((list) => [...list, account]);
    writeStore('he.accounts', this.accounts());
    this.setUser(account);
    return null;
  }

  login(email: string): string | null {
    const account = this.accounts().find((item) => item.email === email.trim().toLowerCase());
    if (!account) return 'No encontramos una cuenta con ese correo en este navegador.';
    this.setUser(account);
    return null;
  }

  update(changes: Customer): string | null {
    const current = this.user();
    if (!current) return 'Inicia sesión para editar tus datos.';
    const email = changes.email.trim().toLowerCase();
    if (email !== current.email && this.accounts().some((account) => account.email === email)) return 'Ese correo ya lo usa otra cuenta.';
    const updated: Customer = { ...changes, name: clean(changes.name), email, phone: changes.phone.trim() };
    this.accounts.update((list) => list.map((account) => (account.email === current.email ? updated : account)));
    this.orders.update((list) => list.map((order) => (order.customer.email === current.email ? { ...order, customer: updated } : order)));
    writeStore('he.accounts', this.accounts());
    writeStore('he.orders', this.orders());
    this.setUser(updated);
    return null;
  }

  logout(): void {
    this.setUser(null);
  }

  /* número de orden tipo tienda: HE-AAMMDD-NNNNN
     fecha de Lima + segundo del día (00000–86399), así no se repite entre pedidos.
     Cuando haya API, el número correlativo lo dará el servidor ✿ */
  nextOrderCode(): string {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Lima', year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((part) => [part.type, part.value]));
    let seconds = (+parts['hour'] * 3600) + (+parts['minute'] * 60) + (+parts['second']);
    const prefix = `HE-${parts['year']}${parts['month']}${parts['day']}-`;
    const used = new Set(this.orders().map((order) => order.code));
    while (used.has(prefix + String(seconds).padStart(5, '0'))) seconds = (seconds + 1) % 86400;
    return prefix + String(seconds).padStart(5, '0');
  }

  saveOrder(order: Order): void {
    this.orders.update((list) => [order, ...list]);
    writeStore('he.orders', this.orders());
  }

  private setUser(user: Customer | null): void {
    this.user.set(user);
    writeStore('he.user', user);
  }
}

/* "rosa elena quispe" -> "Rosa Elena Quispe" */
function clean(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es-PE').replace(/(^|\s)(\p{L})/gu, (_, space: string, letter: string) => space + letter.toLocaleUpperCase('es-PE'));
}
