import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../../data/site.data';
import { LettuceComponent } from '../../shared/lettuce.component';
import { TurbineComponent } from '../../shared/turbine.component';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink, LettuceComponent, TurbineComponent],
  template: `
    <section class="wrap story">
      <div>
        <p class="eyebrow">Nosotros</p>
        <h1>Nuevos comienzos, <em class="accent">las mismas raíces.</em></h1>
        <p class="lead">Un día, El Patrón decidió sembrar un nuevo sueño… y así nació HidroEden: un cultivo de hortalizas en {{ site.region }} que apuesta por la hidroponía.</p>
        <p class="lead">Empezamos con lo que mejor sabemos hacer, lechugas frescas y crocantes, y vamos por más hortalizas.</p>
      </div>
      <div class="story__art" aria-hidden="true">
        <app-turbine class="t1" [speed]="8" />
        <app-turbine class="t2" [speed]="12" />
        <div class="orb"><div class="orb__in"><app-lettuce [seed]="31" /></div></div>
      </div>
    </section>

    <section class="section wrap founder">
      <div class="founder__card card">
        <span class="avatar" aria-hidden="true">CS</span>
        <div>
          <p class="eyebrow">Fundador</p>
          <h2>{{ site.founder }}</h2>
          <p class="role">{{ site.founderRole }} de HidroEden</p>
          <p>Desde Satipo, Clinton impulsa una forma distinta de cultivar: con agua, orden y cuidado por la selva central. Su idea es simple, llevar hortalizas limpias y frescas a las mesas de la zona.</p>
        </div>
      </div>
    </section>

    <section class="section pillars">
      <div class="wrap">
        <div class="center-head">
          <p class="eyebrow">Lo que nos mueve</p>
          <h2 class="section-title">Agua, <em class="accent">innovación</em> y entorno</h2>
        </div>
        <div class="pillars__grid">
          <article class="pillar pillar--agua">
            <i class="fa-solid fa-droplet"></i>
            <h3>El agua como método</h3>
            <p>Nuestras lechugas crecen con las raíces en agua con nutrientes. El agua es la base de todo lo que hacemos.</p>
          </article>
          <article class="pillar pillar--hoja">
            <i class="fa-solid fa-leaf"></i>
            <h3>Enfoque ecoambiental</h3>
            <p>Cultivamos sin tierra y con orden, buscando cuidar los recursos de la selva central.</p>
          </article>
          <article class="pillar pillar--sol">
            <i class="fa-solid fa-wind"></i>
            <h3>Innovación</h3>
            <p>Traemos técnicas modernas al campo de Satipo para cultivar mejor, con más limpieza y constancia.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section wrap mv">
      <article class="mv__item card">
        <span class="mv__ic"><i class="fa-solid fa-bullseye"></i></span>
        <h2>Misión</h2>
        <p>Cultivar hortalizas frescas con hidroponía en Satipo, cuidando el agua y el entorno, para llevar a cada mesa productos limpios y de calidad.</p>
      </article>
      <article class="mv__item card">
        <span class="mv__ic"><i class="fa-regular fa-eye"></i></span>
        <h2>Visión</h2>
        <p>Ser la marca referente de hortalizas hidropónicas en la selva central del Perú, reconocida por su innovación y su compromiso ecoambiental.</p>
      </article>
    </section>

    <section class="wrap cta">
      <h2>¿Probamos una lechuga <em class="accent">nacida del agua?</em></h2>
      <a class="btn btn-primary" routerLink="/productos/lechuga-hidroponica">Hacer pedido</a>
    </section>
  `,
  styles: [`
    .story { display: grid; grid-template-columns: 1.1fr .9fr; gap: clamp(28px, 6vw, 72px); align-items: center; padding-block: clamp(40px, 7vw, 80px) 24px; }
    .story h1 { font-size: clamp(2.4rem, 5.4vw, 4.2rem); }
    .story .lead { margin-top: 16px; }
    .story__art { position: relative; display: grid; place-items: center; min-height: 420px; border-radius: 36px; background: linear-gradient(180deg, #C8EBF8, #E6F6E0); border: 1px solid #fff; box-shadow: var(--shadow-lg); overflow: hidden; }
    .t1 { position: absolute; width: 84px; right: 8%; top: 6%; }
    .t2 { position: absolute; width: 56px; left: 10%; top: 20%; opacity: .85; }
    .orb { width: min(300px, 70%); aspect-ratio: 1; padding: 5%; border-radius: 50%; animation: float 6s ease-in-out infinite;
      background: radial-gradient(circle at 30% 25%, #fff, rgba(255, 255, 255, .55) 45%, rgba(189, 230, 246, .6)); border: 1px solid #fff;
      box-shadow: 0 40px 60px -30px rgba(11, 79, 108, .45); }
    .orb__in { display: grid; place-items: center; height: 100%; padding: 12%; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #F4FBEC, #D9F0C9 60%, #BFE3A6); }
    .orb__in app-lettuce { width: 100%; }
    .founder__card { display: flex; gap: 28px; align-items: center; padding: clamp(24px, 4vw, 40px); }
    .avatar { display: grid; place-items: center; flex: none; width: 120px; height: 120px; border-radius: 50%; background: linear-gradient(135deg, var(--agua), var(--laguna)); color: #fff; font: 600 2.4rem var(--display); box-shadow: 0 0 0 8px var(--rocio); }
    .founder h2 { font-size: 2rem; }
    .role { margin: 4px 0 12px; font-weight: 700; color: var(--agua-ink); }
    .founder p:last-child { color: var(--muted); max-width: 70ch; }
    .pillars { background: linear-gradient(180deg, transparent, rgba(189, 230, 246, .45) 30%, rgba(189, 230, 246, .45) 70%, transparent); }
    .center-head { display: grid; justify-items: center; text-align: center; }
    .pillars__grid { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 20px; margin-top: 44px; }
    .pillar { padding: 28px; border-radius: var(--radius); border: 1px solid #fff; box-shadow: var(--shadow); transition: transform .3s var(--ease); }
    .pillar:hover { transform: translateY(-2px); }
    .pillar i { font-size: 1.8rem; }
    .pillar h3 { margin: 16px 0 8px; font-size: 1.35rem; }
    .pillar p { color: var(--muted); }
    .pillar--agua { background: linear-gradient(160deg, #fff, #D6F0FA); }
    .pillar--agua i { color: var(--agua-ink); }
    .pillar--hoja { background: linear-gradient(160deg, #fff, #E1F4D4); }
    .pillar--hoja i { color: var(--hoja-ink); }
    .pillar--sol { background: linear-gradient(160deg, #fff, #EEF3F6); }
    .pillar--sol i { color: var(--laguna); }
    .mv { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .mv__item { padding: 32px; }
    .mv__ic { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 16px; background: var(--rocio); color: var(--agua-ink); font-size: 1.3rem; }
    .mv h2 { margin: 16px 0 8px; font-size: 1.6rem; }
    .mv p { color: var(--muted); }
    .cta { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 20px; margin-bottom: 96px; padding: clamp(28px, 4vw, 44px); border-radius: 32px; background: linear-gradient(120deg, #E9F7E1, #DDF2FB); border: 1px solid #fff; }
    .cta h2 { font-size: clamp(1.6rem, 3.2vw, 2.4rem); }
    @keyframes float { 50% { transform: translateY(-14px); } }
    @media (max-width: 900px) { .story, .mv, .pillars__grid { grid-template-columns: 1fr; } .story__art { min-height: 340px; } }
    @media (max-width: 560px) { .founder__card { flex-direction: column; align-items: flex-start; } .avatar { width: 88px; height: 88px; font-size: 1.8rem; } }
    @media (prefers-reduced-motion: reduce) { .orb { animation: none; } }
  `],
})
export class AboutComponent {
  protected readonly site = SITE;
}
