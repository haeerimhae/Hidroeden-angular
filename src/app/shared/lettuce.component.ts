import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { reducedMotion } from '../core/ui.service';

type Tone = 'dark' | 'mid' | 'heart' | 'front';
interface Leaf { d: string; veins: string; x1: number; y1: number; x2: number; y2: number; tone: Tone; }

const TONES: Record<Tone, [string, string, string]> = {
  dark: ['#cfe9a0', '#4f9a2b', '#3c7d20'],
  mid: ['#e3f4b8', '#6fb63c', '#4f9a2b'],
  heart: ['#f4fbdc', '#b9e07a', '#8cc653'],
  front: ['#eaf7c6', '#86c84a', '#5ea433'],
};

let uid = 0;

/* lechuga ilustrada (no es foto): hojas onduladas generadas con una semilla ✿
   al pasar el mouse o tocarla, sus hojas tiemblan en su sitio */
@Component({
  selector: 'app-lettuce',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 200 200" role="img" [attr.aria-label]="label()" [class.shake]="shaking()"
         (pointerenter)="shake()" (animationend)="done($event)">
      <defs>
        @for (leaf of leaves(); track $index) {
          <linearGradient [attr.id]="id + 'g' + $index" gradientUnits="userSpaceOnUse"
                          [attr.x1]="leaf.x1" [attr.y1]="leaf.y1" [attr.x2]="leaf.x2" [attr.y2]="leaf.y2">
            <stop offset="0" [attr.stop-color]="tones[leaf.tone][0]" />
            <stop offset=".55" [attr.stop-color]="tones[leaf.tone][1]" />
            <stop offset="1" [attr.stop-color]="tones[leaf.tone][2]" />
          </linearGradient>
          <clipPath [attr.id]="id + 'c' + $index"><path [attr.d]="leaf.d" /></clipPath>
        }
        <radialGradient [attr.id]="id + 'sh'"><stop offset="0" stop-color="#0B4F6C" stop-opacity=".28" /><stop offset="1" stop-color="#0B4F6C" stop-opacity="0" /></radialGradient>
        <radialGradient [attr.id]="id + 'hl'"><stop offset="0" stop-color="#fff" stop-opacity=".34" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></radialGradient>
      </defs>
      <ellipse class="shadow" cx="100" cy="178" rx="74" ry="9" [attr.fill]="'url(#' + id + 'sh)'" />
      @for (group of groups; track group) {
        <g class="g g--{{ group }}">
          @for (leaf of leaves(); track $index) {
            @if (groupOf(leaf.tone) === group) {
              <path [attr.d]="leaf.d" [attr.fill]="'url(#' + id + 'g' + $index + ')'" [attr.stroke]="tones[leaf.tone][2]" stroke-width=".9" stroke-linejoin="round" />
              <path [attr.d]="leaf.veins" [attr.clip-path]="'url(#' + id + 'c' + $index + ')'" fill="none" stroke="#f6ffe0" stroke-opacity=".45" stroke-width=".9" stroke-linecap="round" />
            }
          }
        </g>
      }
      <ellipse cx="78" cy="92" rx="46" ry="30" [attr.fill]="'url(#' + id + 'hl)'" pointer-events="none" />
    </svg>
  `,
  styles: [`
    :host { display: block; aspect-ratio: 1; }
    svg { display: block; width: 100%; height: 100%; overflow: visible; cursor: pointer; }
    .g { transform-box: view-box; transform-origin: 100px 172px; }
    .shake .g--back { animation: wobble-a .9s cubic-bezier(.36, .07, .19, .97); }
    .shake .g--heart { animation: wobble-b .9s cubic-bezier(.36, .07, .19, .97) .05s; }
    .shake .g--front { animation: wobble-c .9s cubic-bezier(.36, .07, .19, .97) .02s; }
    @keyframes wobble-a {
      15% { transform: rotate(-3.5deg) scale(1.02); } 30% { transform: rotate(3deg); } 45% { transform: rotate(-2deg) scale(1.01); }
      60% { transform: rotate(1.4deg); } 78% { transform: rotate(-.6deg); }
    }
    @keyframes wobble-b {
      15% { transform: rotate(4.5deg) translateY(-2px); } 30% { transform: rotate(-4deg); } 45% { transform: rotate(2.6deg) translateY(-1px); }
      60% { transform: rotate(-1.6deg); } 78% { transform: rotate(.7deg); }
    }
    @keyframes wobble-c {
      15% { transform: rotate(-2deg) scaleY(.97); } 30% { transform: rotate(2deg) scaleY(1.02); } 45% { transform: rotate(-1.2deg); }
      60% { transform: rotate(.8deg); }
    }
  `],
})
export class LettuceComponent {
  readonly seed = input(7);
  readonly label = input('Ilustración de una lechuga');
  protected readonly id = `lechuga${++uid}-`;
  protected readonly tones = TONES;
  protected readonly groups = ['back', 'heart', 'front'] as const;
  protected readonly shaking = signal(false);
  protected readonly leaves = computed(() => buildLettuce(this.seed()));

  protected groupOf(tone: Tone): 'back' | 'heart' | 'front' {
    return tone === 'heart' ? 'heart' : tone === 'front' ? 'front' : 'back';
  }

  protected shake(): void {
    if (!this.shaking() && !reducedMotion()) this.shaking.set(true);
  }

  protected done(event: AnimationEvent): void {
    if (event.animationName.includes('wobble-a')) this.shaking.set(false);
  }
}

function buildLettuce(seed: number): Leaf[] {
  let state = seed;
  const rnd = () => ((state = (state * 16807) % 2147483647) / 2147483647);
  const P = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const at = (bx: number, by: number, angle: number, r: number): [number, number] => [bx + Math.sin(angle) * r, by - Math.cos(angle) * r];

  const smooth = (pts: [number, number][]) => {
    let d = '';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], b = pts[Math.min(pts.length - 1, i + 2)];
      d += ` C${P(p1[0] + (p2[0] - a[0]) / 6, p1[1] + (p2[1] - a[1]) / 6)} ${P(p2[0] - (b[0] - p1[0]) / 6, p2[1] - (b[1] - p1[1]) / 6)} ${P(p2[0], p2[1])}`;
    }
    return d;
  };

  const leaf = (bx: number, by: number, ang: number, L: number, w: number, waves: number, amp: number, tone: Tone): Leaf => {
    const edge: [number, number][] = [];
    const phase = rnd() * 6.28;
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const prof = Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * u)), 0.7);
      const ruffle = amp * prof * (Math.sin(waves * 6.283 * u + phase) * 0.75 + Math.sin(waves * 13.19 * u + phase * 2) * 0.25);
      edge.push(at(bx, by, ang - w + 2 * w * u, L * (0.62 + 0.38 * prof) + ruffle));
    }
    const sideL = at(bx, by, ang - w * 0.55, L * 0.35);
    const sideR = at(bx, by, ang + w * 0.55, L * 0.35);
    const d = `M${P(bx, by)} Q${P(...sideL)} ${P(...edge[0])}${smooth(edge)} Q${P(...sideR)} ${P(bx, by)} Z`;

    const tip = at(bx, by, ang, L * 0.86);
    const mid = at(bx, by, ang + 0.05, L * 0.45);
    let veins = `M${P(bx, by)} Q${P(...mid)} ${P(...tip)}`;
    for (const f of [0.3, 0.52]) {
      const o = at(bx, by, ang, L * f);
      for (const sign of [-1, 1]) {
        const e = at(bx, by, ang + sign * w * 0.75, L * (f + 0.22));
        veins += ` M${P(...o)} Q${P((o[0] + e[0]) / 2 + sign * 2, (o[1] + e[1]) / 2 - 3)} ${P(...e)}`;
      }
    }
    const end = at(bx, by, ang, L);
    return { d, veins, x1: bx, y1: by, x2: +end[0].toFixed(1), y2: +end[1].toFixed(1), tone };
  };

  const leaves: Leaf[] = [];
  [-1.32, -0.8, -0.27, 0.27, 0.8, 1.32].forEach((a) => leaves.push(leaf(100, 142, a + (rnd() - 0.5) * 0.12, 74 + rnd() * 6, 0.5, 3, 3.2, 'dark')));
  [-0.95, -0.48, 0, 0.48, 0.95].forEach((a) => leaves.push(leaf(100, 140, a + (rnd() - 0.5) * 0.1, 60 + rnd() * 5, 0.46, 3, 2.8, 'mid')));
  [-0.42, 0.06, 0.5].forEach((a) => leaves.push(leaf(100, 132, a, 40 + rnd() * 4, 0.5, 2.5, 2.2, 'heart')));
  [-1.12, 1.12].forEach((a) => leaves.push(leaf(100, 170, a, 66 + rnd() * 4, 0.52, 3, 3, 'front')));
  [-0.5, 0.5].forEach((a) => leaves.push(leaf(100, 174, a, 58 + rnd() * 4, 0.5, 3, 3, 'front')));
  leaves.push(leaf(100, 176, 0, 48, 0.42, 2.5, 2.4, 'front'));
  return leaves;
}
