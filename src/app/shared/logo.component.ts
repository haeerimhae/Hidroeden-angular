import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="logo" [class.logo--light]="light()">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs><linearGradient id="gota" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5FD0EC" /><stop offset="1" stop-color="#0B4F6C" /></linearGradient></defs>
        <path d="M32 4C32 4 10 28 10 41a22 22 0 0 0 44 0C54 28 32 4 32 4Z" fill="url(#gota)" />
        <path d="M32 50c0-10 5-17 13-20-1 10-6 17-13 20Zm0 0c0-8-4-13-10-15 1 8 5 13 10 15Z" fill="#9BE16A" />
        <ellipse cx="24" cy="30" rx="4" ry="7" fill="#fff" opacity=".35" transform="rotate(25 24 30)" />
      </svg>
      <span class="word">Hidro<b>Eden</b></span>
    </span>
  `,
  styles: [`
    .logo { display: inline-flex; align-items: center; gap: 8px; }
    svg { width: 30px; height: 30px; flex: none; }
    .word { font: 700 1.35rem/1 var(--display); letter-spacing: -.02em; color: var(--laguna); }
    .word b { font-weight: 700; color: var(--hoja-ink); }
    .logo--light .word { color: #fff; }
    .logo--light .word b { color: #A9E27E; }
  `],
})
export class LogoComponent {
  readonly light = input(false);
}
