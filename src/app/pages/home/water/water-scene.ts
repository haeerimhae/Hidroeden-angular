/* convierte la portada (HTML + SVG) en capas de imagen que el agua puede doblar.
   posiciones, colores y letras salen del propio HTML/CSS: si cambias un texto o un color, el agua lo sigue ✿ */

export interface Box { x: number; y: number; w: number; h: number; }
export interface Layer extends Box { image: HTMLCanvasElement; }
export interface TurbineLayers { tower: Layer; rotor: Layer; hub: [number, number]; angle: number; period: number; }
export interface Scene {
  width: number;
  height: number;
  textTop: number; /* la línea de agua nunca toca el texto */
  base: Layer;
  turbines: TurbineLayers[];
  orb: Layer;
  leaves: Layer[];
  root: [number, number];
  shine: Layer;
  bubbles: Layer[];
  bubble: HTMLCanvasElement;
}

const SHADOW = 0.28;

export async function buildScene(hero: HTMLElement, canvas: HTMLElement, scale: number): Promise<Scene> {
  const find = <T extends Element>(selector: string) => hero.querySelector<T>(selector)!;

  /* se mide todo de una vez y sin animaciones, para que nada salga movido */
  hero.classList.add('measuring');
  const frame = canvas.getBoundingClientRect();
  const boxOf = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { x: r.left - frame.left, y: r.top - frame.top, w: r.width, h: r.height };
  };
  const hillsEl = find<SVGSVGElement>('.hills');
  const wavesEl = find<SVGSVGElement>('.waves');
  const lettuceEl = find<SVGSVGElement>('.orb__inner svg');
  const turbineEls = Array.from(hero.querySelectorAll<SVGSVGElement>('.turbine svg'));
  const hillsBox = boxOf(hillsEl), wavesBox = boxOf(wavesEl), lettuceBox = boxOf(lettuceEl);
  const orbBox = boxOf(find('.orb')), innerBox = boxOf(find('.orb__inner'));
  const turbineBoxes = turbineEls.map(boxOf);
  const bubbleBoxes = Array.from(hero.querySelectorAll('.hero__art > .bub')).map(boxOf);
  const textTop = boxOf(find('.hero__text')).y;
  const words = readWords(find('.hero__text'), frame);
  hero.classList.remove('measuring');

  const angles = turbineEls.map((svg) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(svg.querySelector('.rotor')!).transform);
    return Math.atan2(matrix.b, matrix.a);
  });

  const raster = (svg: SVGSVGElement, box: Box, prepare?: (clone: SVGSVGElement) => void) => svgToCanvas(svg, box, scale, prepare);
  const wavesInk = getComputedStyle(wavesEl);
  const [hills, waves, turbines, leaves] = await Promise.all([
    raster(hillsEl, hillsBox),
    raster(wavesEl, wavesBox, (svg) => {
      svg.setAttribute('stroke', wavesInk.stroke);
      svg.setAttribute('stroke-width', '1.4');
    }),
    Promise.all(turbineEls.map(async (svg, i): Promise<TurbineLayers> => {
      const box = turbineBoxes[i];
      const [tower, rotor] = await Promise.all([
        raster(svg, box, (clone) => clone.querySelector('.rotor')!.remove()),
        raster(svg, box, (clone) => clone.querySelector(':scope > path')!.remove()),
      ]);
      return {
        tower: { ...box, image: tower },
        rotor: { ...box, image: rotor },
        hub: [box.x + box.w / 2, box.y + (box.w * 60) / 120],
        angle: angles[i],
        period: parseFloat(svg.style.getPropertyValue('--spin')) || 9,
      };
    })),
    /* hojas de atrás, corazón y hojas de adelante por separado, para que tiemblen como antes */
    Promise.all(['back', 'heart', 'front'].map(async (group): Promise<Layer> => ({
      ...lettuceBox,
      image: await raster(lettuceEl, lettuceBox, (clone) => {
        clone.querySelectorAll('.g').forEach((g) => { if (!g.classList.contains(`g--${group}`)) g.remove(); });
        clone.querySelectorAll(':scope > ellipse').forEach((e) => {
          if (group !== (e.classList.contains('shadow') ? 'back' : 'front')) e.remove();
        });
      }),
    }))),
  ]);

  const width = frame.width, height = frame.height;
  const base = paint(width, height, scale, (ctx) => {
    paintSky(ctx, width, height);
    ctx.drawImage(hills, hillsBox.x, hillsBox.y, hillsBox.w, hillsBox.h);
    ctx.globalAlpha = parseFloat(wavesInk.opacity);
    ctx.drawImage(waves, wavesBox.x, wavesBox.y, wavesBox.w, wavesBox.h);
    ctx.globalAlpha = 1;
    words(ctx);
  });

  return {
    width,
    height,
    textTop,
    base: { x: 0, y: 0, w: width, h: height, image: base },
    turbines,
    orb: paintOrb(orbBox, innerBox, scale),
    leaves,
    root: [lettuceBox.x + lettuceBox.w / 2, lettuceBox.y + lettuceBox.h * 0.86],
    shine: paintShine(orbBox, scale),
    bubbles: bubbleBoxes.map((box) => ({ ...box, image: paintBubble(box.w, scale) })),
    bubble: paintBubble(24, scale),
  };
}

/* ---------- letras ---------- */
function readWords(root: HTMLElement, frame: DOMRect): (ctx: CanvasRenderingContext2D) => void {
  const items: { text: string; x: number; y: number; style: CSSStyleDeclaration; color: string }[] = [];
  const spaced = 'letterSpacing' in CanvasRenderingContext2D.prototype;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement!;
    if (parent.closest('.btn')) continue; /* los botones flotan: siguen siendo HTML nítido */
    const style = getComputedStyle(parent);
    const color = style.color;
    /* si el navegador no sabe espaciar letras en canvas, se dibuja letra por letra */
    for (const match of (node.textContent ?? '').matchAll(spaced ? /\S+/g : /\S/gu)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getClientRects()[0];
      if (!rect) continue;
      const text = style.textTransform === 'uppercase' ? match[0].toLocaleUpperCase('es') : match[0];
      items.push({ text, x: rect.left - frame.left, y: rect.top - frame.top, style, color });
    }
  }
  const eyebrow = root.querySelector('.eyebrow');
  const dotRect = eyebrow?.getBoundingClientRect();
  const dotColor = eyebrow ? getComputedStyle(eyebrow, '::before').backgroundColor : '';

  return (ctx) => {
    ctx.textBaseline = 'alphabetic';
    for (const { text, x, y, style, color } of items) {
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if (spaced) ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y + ctx.measureText(text).fontBoundingBoxAscent);
    }
    if (dotRect) {
      const x = dotRect.left - frame.left + 4, y = dotRect.top - frame.top + dotRect.height / 2;
      ctx.fillStyle = dotColor;
      ctx.globalAlpha = 0.2;
      disc(ctx, x, y, 8);
      ctx.globalAlpha = 1;
      disc(ctx, x, y, 4);
    }
  };
}

/* ---------- dibujo ---------- */
function paint(w: number, h: number, scale: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.scale(canvas.width / w, canvas.height / h);
  draw(ctx);
  return canvas;
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function stops(gradient: CanvasGradient, list: [number, string][]): CanvasGradient {
  list.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}

/* mismos degradados que .hero en home.component.css */
function paintSky(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = stops(ctx.createLinearGradient(0, 0, 0, h), [[0, '#BFE7F7'], [0.55, '#DDF2FB'], [1, '#E9F7E1']]);
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.8, h * 0.1);
  ctx.scale(w * 0.6, h * 0.7);
  ctx.fillStyle = stops(ctx.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, 'rgba(255,255,255,.9)'], [0.6, 'rgba(255,255,255,0)']]);
  ctx.fillRect(-2, -2, 4, 4);
  ctx.restore();
}

/* mismos degradados que .orb y .orb__inner */
function paintOrb(orb: Box, inner: Box, scale: number): Layer {
  const pad = orb.w * SHADOW, d = orb.w, r = d / 2;
  const box = { x: orb.x - pad, y: orb.y - pad, w: d + pad * 2, h: d + pad * 2 };
  const image = paint(box.w, box.h, scale, (ctx) => {
    const c = pad + r;
    ctx.save();
    ctx.translate(c, c + d * 0.5);
    ctx.scale(r * 0.8, r * 0.26);
    ctx.fillStyle = stops(ctx.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, 'rgba(11,79,108,.34)'], [0.6, 'rgba(11,79,108,.14)'], [1, 'rgba(11,79,108,0)']]);
    disc(ctx, 0, 0, 1);
    ctx.restore();

    ctx.fillStyle = stops(ctx.createRadialGradient(pad + d * 0.3, pad + d * 0.25, 0, pad + d * 0.3, pad + d * 0.25, d * 1.03),
      [[0, 'rgba(255,255,255,.95)'], [0.45, 'rgba(255,255,255,.55)'], [1, 'rgba(189,230,246,.6)']]);
    disc(ctx, c, c, r);
    ctx.fillStyle = stops(ctx.createRadialGradient(c, c - d * 0.05, r * 0.8, c, c - d * 0.05, r * 1.1), [[0, 'rgba(18,164,201,0)'], [1, 'rgba(18,164,201,.3)']]);
    disc(ctx, c, c, r);
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(c, c, r - 0.6, 0, Math.PI * 2);
    ctx.stroke();

    const ir = inner.w / 2, iy = pad + (inner.y - orb.y), ix = pad + (inner.x - orb.x) + ir;
    ctx.fillStyle = stops(ctx.createRadialGradient(ix, iy + ir * 0.7, 0, ix, iy + ir * 0.7, ir * 1.64), [[0, '#F4FBEC'], [0.6, '#D9F0C9'], [1, '#BFE3A6']]);
    disc(ctx, ix, iy + ir, ir);
    ctx.fillStyle = stops(ctx.createRadialGradient(ix, iy + ir * 0.9, ir * 0.8, ix, iy + ir * 0.9, ir * 1.1), [[0, 'rgba(62,127,30,0)'], [1, 'rgba(62,127,30,.24)']]);
    disc(ctx, ix, iy + ir, ir);
  });
  return { ...box, image };
}

function paintShine(orb: Box, scale: number): Layer {
  const w = orb.w * 0.3, h = orb.w * 0.16;
  const box = { x: orb.x + orb.w * 0.14 + w / 2 - w * 0.6, y: orb.y + orb.w * 0.09 + h / 2 - w * 0.6, w: w * 1.2, h: w * 1.2 };
  const image = paint(box.w, box.h, scale, (ctx) => {
    ctx.translate(box.w / 2, box.h / 2);
    ctx.rotate((-28 * Math.PI) / 180);
    ctx.fillStyle = stops(ctx.createLinearGradient(0, -h / 2, 0, h / 2), [[0, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]);
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  return { ...box, image };
}

function paintBubble(d: number, scale: number): HTMLCanvasElement {
  return paint(d, d, scale, (ctx) => {
    ctx.fillStyle = stops(ctx.createRadialGradient(d * 0.3, d * 0.3, 0, d * 0.3, d * 0.3, d),
      [[0, '#fff'], [0.3, 'rgba(255,255,255,.6)'], [0.7, 'rgba(189,230,246,.45)'], [1, 'rgba(18,164,201,.2)']]);
    disc(ctx, d / 2, d / 2, d / 2 - 0.5);
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath();
    ctx.arc(d / 2, d / 2, d / 2 - 1, 0, Math.PI * 2);
    ctx.stroke();
  });
}

async function svgToCanvas(svg: SVGSVGElement, box: Box, scale: number, prepare?: (clone: SVGSVGElement) => void): Promise<HTMLCanvasElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  prepare?.(clone);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(Math.ceil(box.w * scale)));
  clone.setAttribute('height', String(Math.ceil(box.h * scale)));
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
  await image.decode();
  return paint(box.w, box.h, scale, (ctx) => ctx.drawImage(image, 0, 0, box.w, box.h));
}
