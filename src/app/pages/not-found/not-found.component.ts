import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LettuceComponent } from '../../shared/lettuce.component';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, LettuceComponent],
  template: `
    <section class="wrap nf">
      <div class="pic"><app-lettuce [seed]="41" /></div>
      <p class="eyebrow">Error 404</p>
      <h1>Esta página se fue con <em class="accent">la corriente</em></h1>
      <p class="lead">No la encontramos, pero nuestras lechugas siguen aquí.</p>
      <div class="actions">
        <a class="btn btn-primary" routerLink="/">Ir al inicio</a>
        <a class="btn btn-line" routerLink="/productos">Ver productos</a>
      </div>
    </section>
  `,
  styles: [`
    .nf { display: grid; justify-items: center; gap: 10px; padding-block: 64px 96px; text-align: center; }
    .pic { width: 160px; }
    h1 { font-size: clamp(2rem, 5vw, 3.4rem); }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 16px; }
  `],
})
export class NotFoundComponent {}
