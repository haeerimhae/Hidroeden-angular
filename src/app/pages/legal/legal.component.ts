import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

interface LegalPage { title: string; intro: string; sections: { h: string; p: string }[]; }

/* textos base: revisarlos con HidroEden antes de publicar ✍️ */
const PAGES: Record<string, LegalPage> = {
  'como-comprar': {
    title: 'Cómo comprar',
    intro: 'Hacer tu pedido en HidroEden toma un par de minutos.',
    sections: [
      { h: '1. Elige tus productos', p: 'Agrega la cantidad de lechugas que necesitas al carrito. Tu carrito se guarda en este navegador aunque no tengas cuenta.' },
      { h: '2. Completa tus datos', p: 'Al finalizar la compra indica tu nombre, celular, dirección o referencia de entrega, la fecha y la hora aproximada, y el comprobante que necesitas.' },
      { h: '3. Paga con Yape o Plin', p: 'Elige tu método de pago. Te mostramos el QR, el número y el monto exacto; paga y toca “Finalizar compra”.' },
      { h: '4. Envía tu constancia', p: 'Recibirás tu número de orden. Envíanos la captura de tu constancia por WhatsApp; validamos tu pago y coordinamos la entrega.' },
    ],
  },
  terminos: {
    title: 'Términos y condiciones',
    intro: 'Al hacer un pedido en esta web aceptas estas condiciones.',
    sections: [
      { h: 'Pedidos', p: 'Los pedidos se confirman por WhatsApp. El precio publicado es por unidad; el costo de envío se informa antes del pago.' },
      { h: 'Pagos', p: 'Aceptamos Yape y Plin. Validamos tu pago cuando recibimos tu constancia y luego preparamos tu pedido.' },
      { h: 'Entregas', p: 'La fecha y hora de entrega se coordinan con cada cliente según disponibilidad y zona.' },
      { h: 'Productos frescos', p: 'Al tratarse de hortalizas frescas, si tienes algún problema con tu pedido escríbenos el mismo día de la entrega para ayudarte.' },
    ],
  },
  privacidad: {
    title: 'Privacidad',
    intro: 'Cuidamos los datos que nos compartes.',
    sections: [
      { h: 'Qué datos usamos', p: 'Tu nombre, celular, correo y dirección de entrega, solo para atender tus pedidos.' },
      { h: 'Dónde se guardan', p: 'Por ahora tu carrito, tu cuenta y tus pedidos se guardan en tu propio navegador. Puedes borrarlos limpiando los datos del sitio.' },
      { h: 'Con quién los compartimos', p: 'Con nadie. Tu pedido nos llega por WhatsApp y solo lo usamos para coordinar la entrega.' },
    ],
  },
};

@Component({
  selector: 'app-legal',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (data(); as d) {
      <section class="page-head wrap">
        <p class="eyebrow">Ayuda</p>
        <h1>{{ d.title }}</h1>
        <p class="lead">{{ d.intro }}</p>
      </section>
      <section class="wrap body card">
        @for (s of d.sections; track s.h) { <h2>{{ s.h }}</h2><p>{{ s.p }}</p> }
      </section>
    } @else {
      <section class="page-head wrap"><h1>Página no encontrada</h1><a class="btn btn-primary" routerLink="/">Ir al inicio</a></section>
    }
  `,
  styles: [`
    .body { max-width: 800px; margin-bottom: 96px; padding: clamp(24px, 4vw, 44px); }
    h2 { margin: 26px 0 8px; font-size: 1.3rem; }
    h2:first-child { margin-top: 0; }
    p { color: var(--muted); }
  `],
})
export class LegalComponent {
  readonly page = input.required<string>();
  protected readonly data = computed(() => PAGES[this.page()]);
}
