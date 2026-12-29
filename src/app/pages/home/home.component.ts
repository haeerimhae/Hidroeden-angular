import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CatalogService, soles } from '../../core/catalog.service';
import { NewsletterService } from '../../core/newsletter.service';
import { UiService } from '../../core/ui.service';
import { FAQS, SITE } from '../../data/site.data';
import { LETTUCE_PHOTOS, photoUrl } from '../../data/photos.data';
import { LettuceComponent } from '../../shared/lettuce.component';
import { ProductCardComponent } from '../../shared/product-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, FormsModule, LettuceComponent, ProductCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly cart = inject(CartService);
  private readonly ui = inject(UiService);
  private readonly newsletter = inject(NewsletterService);
  protected readonly lettuce = inject(CatalogService).bySlug('lechuga-hidroponica')!;
  protected readonly site = SITE;
  protected readonly faqs = FAQS;
  protected readonly money = (value: number) => soles.format(value);
  protected readonly open = signal(0);
  protected readonly photos = LETTUCE_PHOTOS.slice(0, 5);
  protected readonly photoUrl = photoUrl;
  /* si una foto no carga, se esconde su casilla */
  protected hideCell(e: Event) { (e.target as HTMLElement).closest('li')?.setAttribute('hidden', ''); }
  /* posiciones de las lechugas en los dos canales de la portada */
  protected readonly youngRow = Array.from({ length: 7 }, (_, i) => 132 + i * 60);
  protected readonly grownRow = Array.from({ length: 6 }, (_, i) => 140 + i * 72);
  protected email = '';
  protected readonly notice = signal('');
  private readonly why = viewChild<ElementRef<HTMLElement>>('why');
  private readonly field = viewChild<ElementRef<HTMLElement>>('field');

  constructor() {
    /* la gota baja al ritmo del scroll: mientras lees, cae; al terminar, salpica ٩(◕‿◕)۶ */
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      /* mosaico de fotos: cada cuadro aparece al llegar con el scroll */
      const field = this.field()?.nativeElement;
      if (field) {
        const seen = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) return;
          field.classList.add('in');
          seen.disconnect();
        }, { threshold: 0.2 });
        seen.observe(field);
        destroyRef.onDestroy(() => seen.disconnect());
      }
    });
    afterNextRender(() => {
      const section = this.why()?.nativeElement;
      if (!section) return;
      const art = section.querySelector<HTMLElement>('.why__art')!;
      const drop = section.querySelector<HTMLElement>('.why__drop')!;
      const items = Array.from(section.querySelectorAll<HTMLElement>('.reasons li'));
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let frame = 0;
      let landed = false;

      const update = () => {
        frame = 0;
        const rect = section.getBoundingClientRect();
        const vh = window.innerHeight;
        if (rect.top < vh * 0.85) section.classList.add('in');
        /* empieza cuando la sección asoma y termina cuando ya la leíste casi toda */
        const progress = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.8 - rect.top) / (rect.height * 0.85)));
        const eased = progress * progress * (3 - 2 * progress);
        const travel = Math.max(0, art.clientHeight - drop.offsetHeight - 20);
        art.style.setProperty('--fall', `${(eased * travel).toFixed(1)}px`);
        items.forEach((item, i) => item.classList.toggle('on', progress >= 0.28 + i * 0.24));
        section.classList.toggle('falling', progress > 0.02 && progress < 0.98);
        if (progress >= 0.98 && !landed) {
          landed = true;
          section.classList.add('landed');
        } else if (progress < 0.6 && landed) {
          /* si sube de nuevo, la gota vuelve a subir y puede caer otra vez */
          landed = false;
          section.classList.remove('landed');
        }
      };
      const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
      update();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        cancelAnimationFrame(frame);
      });
    });
  }

  protected readonly steps = [
    { icon: 'fa-seedling', title: 'Germinamos', text: 'Las semillas brotan en pequeños cubos, protegidas y con humedad justa.' },
    { icon: 'fa-droplet', title: 'Raíces en agua', text: 'Pasan a canales donde sus raíces toman agua con nutrientes, sin tierra.' },
    { icon: 'fa-sun', title: 'Crecen con luz', text: 'Crecen en Satipo, cuidadas día a día hasta formar una cabeza tierna.' },
    { icon: 'fa-hand-holding-heart', title: 'Cosechamos', text: 'Las cosechamos frescas para que lleguen crocantes a tu mesa.' },
  ];

  protected readonly reasons = [
    { icon: 'fa-droplet', title: 'Cuidamos el agua', text: 'El agua circula y se reutiliza en el sistema, en lugar de perderse en el suelo.' },
    { icon: 'fa-leaf', title: 'Enfoque ecoambiental', text: 'Cultivamos con respeto por el entorno de la selva central y su biodiversidad.' },
    { icon: 'fa-lightbulb', title: 'Innovación en el campo', text: 'Traemos la hidroponía a Satipo para cultivar de forma más limpia y ordenada.' },
  ];

  protected orderNow(): void {
    this.cart.add(this.lettuce.slug, 1);
    this.ui.cartOpen.set(true);
  }

  protected subscribe(): void {
    const email = this.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return this.notice.set('Escribe un correo válido.');
    this.notice.set(this.newsletter.subscribe(email) ? '¡Listo! Te avisaremos apenas salgan nuevas hortalizas.' : 'Ese correo ya está en la lista.');
    this.email = '';
  }
}
