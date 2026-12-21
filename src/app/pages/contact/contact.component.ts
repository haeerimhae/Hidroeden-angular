import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import { AccountService } from '../../core/account.service';
import { whatsappUrl } from '../../core/whatsapp';
import { SITE } from '../../data/site.data';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <section class="page-head wrap">
      <p class="eyebrow">Contacto</p>
      <h1>Conversemos por <em class="accent">WhatsApp</em></h1>
      <p class="lead">Pedidos, pedidos por mayor para negocios o cualquier duda: te respondemos por WhatsApp.</p>
    </section>

    <section class="wrap layout">
      <div class="channels">
        <a class="channel channel--wsp" [href]="wsp" target="_blank" rel="noopener">
          <i class="fa-brands fa-whatsapp"></i>
          <div><b>WhatsApp</b><span>{{ site.phone }}</span></div>
          <i class="fa-solid fa-arrow-up-right-from-square go"></i>
        </a>
        <a class="channel" [href]="tel">
          <i class="fa-solid fa-phone"></i>
          <div><b>Llámanos</b><span>{{ site.phoneIntl }}</span></div>
        </a>
        <div class="channel">
          <i class="fa-solid fa-location-dot"></i>
          <div><b>Dónde estamos</b><span>{{ site.region }}</span></div>
        </div>
        <div class="channel">
          <i class="fa-solid fa-mobile-screen"></i>
          <div><b>Pagos</b><span>Yape, después de confirmar tu pedido</span></div>
        </div>
        <div class="map">
          <iframe [src]="map" title="Mapa de Satipo, Junín" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
        </div>
      </div>

      <form class="form card" [formGroup]="form" (ngSubmit)="send()" novalidate>
        <h2>Escríbenos</h2>
        <label class="field">
          <span>Nombre</span>
          <input class="input" formControlName="name" autocomplete="name">
        </label>
        <label class="field">
          <span>Motivo</span>
          <select class="input" formControlName="topic">
            @for (t of topics; track t) { <option [value]="t">{{ t }}</option> }
          </select>
        </label>
        <label class="field">
          <span>Mensaje</span>
          <textarea class="input" rows="5" formControlName="message" placeholder="Cuéntanos qué necesitas"></textarea>
        </label>
        @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
        <button class="btn btn-wsp btn-block" type="submit"><i class="fa-brands fa-whatsapp"></i> Enviar por WhatsApp</button>
        <p class="note">Se abrirá WhatsApp con tu mensaje listo para enviar.</p>
      </form>
    </section>
  `,
  styles: [`
    .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; align-items: start; padding-block: 16px 96px; }
    .channels { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .channel { display: flex; align-items: center; gap: 14px; padding: 18px; border-radius: 20px; background: #fff; border: 1px solid var(--line); color: inherit; text-decoration: none; transition: transform .25s var(--ease), box-shadow .25s; }
    a.channel:hover { transform: translateY(-2px); box-shadow: var(--shadow); }
    .channel > i:first-child { display: grid; place-items: center; flex: none; width: 48px; height: 48px; border-radius: 16px; background: var(--rocio); color: var(--agua-ink); font-size: 1.2rem; }
    .channel b { display: block; font: 600 1.05rem var(--display); color: var(--laguna); }
    .channel span { color: var(--muted); font-size: .92rem; }
    .channel--wsp { grid-column: 1 / -1; background: linear-gradient(120deg, #E6F8EC, #fff); }
    .channel--wsp > i:first-child { background: #1FAF55; color: #fff; font-size: 1.6rem; }
    .channel--wsp b { font-size: 1.3rem; }
    .go { margin-left: auto; color: var(--muted); }
    .map { grid-column: 1 / -1; overflow: hidden; height: 260px; border-radius: 20px; border: 1px solid var(--line); background: var(--rocio); }
    .map iframe { width: 100%; height: 100%; border: 0; }
    .form { display: grid; gap: 14px; padding: clamp(22px, 4vw, 32px); }
    .form h2 { font-size: 1.6rem; margin-bottom: 4px; }
    textarea.input { resize: vertical; }
    .note { font-size: .85rem; color: var(--muted); text-align: center; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
    @media (max-width: 520px) { .channels { grid-template-columns: 1fr; } }
  `],
})
export class ContactComponent {
  protected readonly site = SITE;
  protected readonly tel = 'tel:' + SITE.phoneIntl.replace(/\s/g, '');
  protected readonly wsp = whatsappUrl('Hola HidroEden, quiero hacer una consulta 🥬');
  protected readonly map = inject(DomSanitizer).bypassSecurityTrustResourceUrl('https://maps.google.com/maps?q=Satipo%2C%20Jun%C3%ADn%2C%20Per%C3%BA&z=13&output=embed');
  protected readonly topics = ['Quiero hacer un pedido', 'Pedido por mayor para mi negocio', 'Consulta sobre la entrega', 'Otra consulta'];
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [inject(AccountService).user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
    topic: [this.topics[0]],
    message: ['', [Validators.required, Validators.minLength(5)]],
  });

  protected send(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Escribe tu nombre y un mensaje.');
      return;
    }
    this.error.set('');
    const { name, topic, message } = this.form.getRawValue();
    window.open(whatsappUrl(`Hola HidroEden, soy ${name.trim()}.\n${topic}:\n${message.trim()}`), '_blank', 'noopener');
  }
}
