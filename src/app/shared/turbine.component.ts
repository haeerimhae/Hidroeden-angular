import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/* molino eólico con hélices que giran (energía limpia + agua) */
@Component({
  selector: 'app-turbine',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 120 260" aria-hidden="true" [style.--spin]="speed() + 's'">
      <defs>
        <linearGradient id="torre" x1="0" x2="1"><stop offset="0" stop-color="#ffffff" /><stop offset=".6" stop-color="#e3f1f7" /><stop offset="1" stop-color="#b9d6e3" /></linearGradient>
        <linearGradient id="aspa" x1="0" x2="1"><stop offset="0" stop-color="#ffffff" /><stop offset="1" stop-color="#cfe4ee" /></linearGradient>
      </defs>
      <path d="M56 62 L64 62 L67 258 L53 258 Z" fill="url(#torre)" stroke="#a9c9d8" stroke-width=".6" />
      <g class="rotor">
        @for (angle of [0, 120, 240]; track angle) {
          <path [attr.transform]="'rotate(' + angle + ' 60 60)'" d="M60 60 C57 46 56.5 20 58.6 4 C59.2 1 60.8 1 61.4 4 C62.6 22 62.6 46 60 60 Z" fill="url(#aspa)" stroke="#a9c9d8" stroke-width=".6" />
        }
        <circle cx="60" cy="60" r="5.2" fill="#fff" stroke="#a9c9d8" stroke-width=".8" />
      </g>
    </svg>
  `,
  styles: [`
    :host { display: block; }
    svg { display: block; width: 100%; height: auto; overflow: visible; filter: drop-shadow(0 8px 10px rgba(11, 79, 108, .12)); }
    .rotor { transform-origin: 60px 60px; animation: spin var(--spin, 9s) linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .rotor { animation: none; } }
  `],
})
export class TurbineComponent {
  readonly speed = input(9);
}
