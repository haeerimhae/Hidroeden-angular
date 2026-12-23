import { gsap } from 'gsap';
import { Layer, Scene, buildScene } from './water-scene';
import { DROP_FRAG, MAP_FRAG, QUAD_VERT, SPRITE_FRAG, SPRITE_VERT, WATER_FRAG, WAVE_FRAG } from './water.shaders';

/* ---------- perillas para ajustar el agua ---------- */
const CELL = 5;            /* px por celda de la simulación: menos = ondas más finas */
const WAKE_RADIUS = 23;    /* grosor de la estela del cursor */
const WAKE_FORCE = 0.2;    /* fuerza de la estela */
const TAP_FORCE = 1.3;     /* fuerza de la onda al hacer clic o tocar */
const FILL_SECONDS = 2.1;  /* cuánto tarda en sumergirse la portada */
const RISING = 11;         /* burbujitas que suben */

interface Program { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null>; }
interface Target { texture: WebGLTexture; buffer: WebGLFramebuffer; w: number; h: number; }
interface Sprite extends Layer { texture: WebGLTexture; }
interface Drop { x0: number; y0: number; x1: number; y1: number; radius: number; force: number; }
interface Riser { x: number; y: number; size: number; speed: number; phase: number; }

/* devuelve la función para apagarlo, o null si el equipo no puede (queda la portada normal) */
export async function startWater(hero: HTMLElement, canvas: HTMLCanvasElement): Promise<(() => void) | null> {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const water = new Water(hero, canvas, gl);
  return (await water.start()) ? () => water.stop() : null;
}

class Water {
  private readonly programs: Record<'sprite' | 'drop' | 'wave' | 'map' | 'final', Program>;
  private scene!: Scene;
  private sprites!: { base: Sprite; turbines: { tower: Sprite; rotor: Sprite }[]; orb: Sprite; leaves: Sprite[]; shine: Sprite; bubbles: Sprite[]; bubble: Sprite };
  private textures: WebGLTexture[] = [];
  private sceneTarget?: Target;
  private sim: Target[] = [];
  private map?: Target;
  private drops: Drop[] = [];
  private risers: Riser[] = [];
  private readonly state = { level: 1.06, slosh: 1, wobble: 0 };
  private readonly cleanups: (() => void)[] = [];
  private timeline?: gsap.core.Timeline;
  private frame = 0;
  private last = 0;
  private time = 0;
  private debt = 0;
  private visible = true;
  private stopped = false;
  private pointer: [number, number] | null = null;
  private overOrb = false;
  private lastTouch = 0;
  private maxScale = 2;
  private slow = 0;
  private measured = 0;
  private building = 0;

  constructor(private readonly hero: HTMLElement, private readonly canvas: HTMLCanvasElement, private readonly gl: WebGL2RenderingContext) {
    this.programs = {
      sprite: this.compile(SPRITE_VERT, SPRITE_FRAG),
      drop: this.compile(QUAD_VERT, DROP_FRAG),
      wave: this.compile(QUAD_VERT, WAVE_FRAG),
      map: this.compile(QUAD_VERT, MAP_FRAG),
      final: this.compile(QUAD_VERT, WATER_FRAG),
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  async start(): Promise<boolean> {
    await this.rebuild();
    if (this.stopped || !this.sceneTarget) return false;
    this.listen();

    /* primero se ve la portada seca, igualita; luego sube el agua y la sumerge */
    this.last = performance.now();
    this.draw(0);
    this.frame = requestAnimationFrame(this.tick);
    this.timeline = gsap.timeline()
      .fromTo(this.canvas, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'none', onComplete: () => this.hero.classList.add('water-on') })
      .to(this.state, { level: 0, duration: FILL_SECONDS, ease: 'power2.inOut' }, '>-0.05')
      .to(this.state, { slosh: 0, duration: 1.6, ease: 'power2.out' }, '>-0.6')
      .call(() => this.pokeOrb(0.9), undefined, 0.35 + FILL_SECONDS * 0.62);
    return true;
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.timeline?.kill();
    gsap.killTweensOf([this.state, this.canvas]);
    this.cleanups.forEach((fn) => fn());
    this.hero.classList.remove('water-on');
    this.canvas.style.visibility = 'hidden';
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  /* ---------- eventos ---------- */
  private listen(): void {
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(type, fn, { passive: true });
      this.cleanups.push(() => el.removeEventListener(type, fn));
    };
    on(this.hero, 'pointermove', (e) => this.move(e));
    on(this.hero, 'pointerleave', () => { this.pointer = null; this.overOrb = false; });
    on(this.hero, 'pointerdown', (e) => {
      const [x, y] = this.locate(e);
      this.pointer = [x, y];
      this.lastTouch = this.time;
      this.push(x, y, x, y, 26, TAP_FORCE);
      if (this.inOrb(x, y)) this.wobble();
    });
    const lost = () => this.stop();
    this.canvas.addEventListener('webglcontextlost', lost);
    this.cleanups.push(() => this.canvas.removeEventListener('webglcontextlost', lost));

    const seen = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      cancelAnimationFrame(this.frame);
      if (this.visible) {
        this.last = performance.now();
        this.frame = requestAnimationFrame(this.tick);
      }
    });
    seen.observe(this.hero);

    let timer = 0;
    const refresh = () => { clearTimeout(timer); timer = window.setTimeout(() => void this.rebuild(), 140); };
    const resized = new ResizeObserver(([entry]) => {
      if (Math.abs(entry.contentRect.width - this.scene.width) > 0.5 || Math.abs(entry.contentRect.height - this.scene.height) > 0.5) refresh();
    });
    resized.observe(this.canvas);
    document.fonts.addEventListener('loadingdone', refresh);
    this.cleanups.push(() => { seen.disconnect(); resized.disconnect(); clearTimeout(timer); document.fonts.removeEventListener('loadingdone', refresh); });
  }

  private locate(e: PointerEvent): [number, number] {
    const box = this.canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  }

  private move(e: PointerEvent): void {
    const [x, y] = this.locate(e);
    if (this.pointer) {
      const [px, py] = this.pointer;
      const travel = Math.hypot(x - px, y - py);
      if (travel < 2) return;
      this.push(px, py, x, y, WAKE_RADIUS, WAKE_FORCE * Math.min(1, 0.3 + travel / 45));
    }
    this.pointer = [x, y];
    this.lastTouch = this.time;
    const over = this.inOrb(x, y);
    if (over && !this.overOrb) this.wobble();
    this.overOrb = over;
  }

  private push(x0: number, y0: number, x1: number, y1: number, radius: number, force: number): void {
    if (this.drops.length < 24) this.drops.push({ x0, y0, x1, y1, radius, force });
  }

  private orbCenter(): [number, number, number] {
    const { x, y, w, h } = this.scene.orb;
    return [x + w / 2, y + h / 2, w / 3.12];
  }

  private inOrb(x: number, y: number): boolean {
    const [cx, cy, r] = this.orbCenter();
    return Math.hypot(x - cx, y - cy) < r;
  }

  private pokeOrb(force: number): void {
    const [cx, cy, r] = this.orbCenter();
    this.push(cx, cy, cx, cy, r * 0.3, force);
    this.wobble();
  }

  /* la lechuga tiembla en su sitio, como antes */
  private wobble(): void {
    if (gsap.isTweening(this.state) && this.state.wobble > 0.15) return;
    gsap.fromTo(this.state, { wobble: 1 }, { wobble: 0, duration: 1.1, ease: 'power2.out', overwrite: 'auto' });
  }

  /* ---------- recursos ---------- */
  private async rebuild(): Promise<void> {
    const turn = ++this.building;
    const scale = Math.min(window.devicePixelRatio || 1, this.maxScale);
    if (this.canvas.clientWidth < 1) return;
    const scene = await buildScene(this.hero, this.canvas, scale);
    if (this.stopped || turn !== this.building) return;

    const gl = this.gl;
    this.textures.forEach((texture) => gl.deleteTexture(texture));
    this.textures = [];
    this.scene = scene;
    scene.turbines.forEach((t) => (t.angle -= (this.time * Math.PI * 2) / t.period)); /* que las aspas no salten */
    const load = (layer: Layer): Sprite => ({ ...layer, texture: this.upload(layer.image) });
    this.sprites = {
      base: load(scene.base),
      turbines: scene.turbines.map((t) => ({ tower: load(t.tower), rotor: load(t.rotor) })),
      orb: load(scene.orb),
      leaves: scene.leaves.map(load),
      shine: load(scene.shine),
      bubbles: scene.bubbles.map(load),
      bubble: load({ x: 0, y: 0, w: 24, h: 24, image: scene.bubble }),
    };

    const w = Math.round(scene.width * scale), h = Math.round(scene.height * scale);
    this.canvas.width = w;
    this.canvas.height = h;
    [this.sceneTarget, this.map, ...this.sim].forEach((target) => this.discard(target));
    const cols = Math.ceil(scene.width / CELL), rows = Math.ceil(scene.height / CELL);
    this.sceneTarget = this.target(w, h, false);
    this.sim = [this.target(cols, rows, true), this.target(cols, rows, true)];
    this.map = this.target(cols, rows, true);
    this.risers = Array.from({ length: RISING }, () => this.riser(Math.random()));
  }

  private riser(from: number): Riser {
    const { width, height } = this.scene;
    return {
      /* más burbujas del lado de la lechuga; pocas cruzan el texto */
      x: width * (Math.random() < 0.78 ? 0.55 + Math.random() * 0.43 : 0.03 + Math.random() * 0.45),
      y: height * (0.15 + from) + 20,
      size: 5 + Math.random() * 11,
      speed: 26 + Math.random() * 34,
      phase: Math.random() * 6.28,
    };
  }

  private compile(vertex: string, fragment: string): Program {
    const gl = this.gl;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'aPos');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'El shader del agua no compiló');
    const at: Program['at'] = {};
    const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < total; i++) {
      const name = gl.getActiveUniform(program, i)!.name;
      at[name] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  }

  private smoothTexture(): WebGLTexture {
    const gl = this.gl;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  private upload(image: HTMLCanvasElement): WebGLTexture {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    const texture = this.smoothTexture();
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    this.textures.push(texture);
    return texture;
  }

  private target(w: number, h: number, float: boolean): Target {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    const texture = this.smoothTexture();
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const buffer = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, buffer, w, h };
  }

  private discard(target?: Target): void {
    if (!target) return;
    this.gl.deleteTexture(target.texture);
    this.gl.deleteFramebuffer(target.buffer);
  }

  /* ---------- cada cuadro ---------- */
  private readonly tick = (now: number): void => {
    if (this.stopped || !this.visible) return;
    this.frame = requestAnimationFrame(this.tick);
    const elapsed = (now - this.last) / 1000;
    this.last = now;
    this.watchSpeed(elapsed);
    this.draw(Math.min(elapsed, 0.05));
  };

  /* si el equipo va lento, baja la resolución una sola vez */
  private watchSpeed(elapsed: number): void {
    if (this.maxScale === 1 || elapsed > 0.5) return;
    this.measured++;
    if (elapsed > 0.03) this.slow++;
    if (this.measured < 90) return;
    if (this.slow > 60 && (window.devicePixelRatio || 1) > 1) {
      this.maxScale = 1;
      void this.rebuild();
    }
    this.measured = this.slow = 0;
  }

  private draw(dt: number): void {
    const gl = this.gl;
    this.time += dt;
    this.debt += dt;
    const restingLine = Math.min(38, this.scene.height * 0.06, this.scene.textTop * 0.45);
    const level = restingLine + this.state.level * this.scene.height;

    this.rise(dt, level);
    /* sin cursor (celular) cae una gota suave de vez en cuando */
    if (this.time - this.lastTouch > 5 && this.state.level < 0.01) {
      this.lastTouch = this.time;
      this.push(...this.randomSpot(), 22, 0.55);
    }

    gl.disable(gl.BLEND);
    for (const drop of this.drops.splice(0)) this.splash(drop);
    for (let steps = 0; this.debt >= 1 / 120 && steps < 8; steps++, this.debt -= 1 / 120) this.wave();
    if (this.debt > 0.05) this.debt = 0;
    this.pass(this.programs.map, this.map!);
    this.simUniforms(this.programs.map);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    this.drawScene(level);

    const { at } = this.pass(this.programs.final, null);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.map!.texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTarget!.texture);
    gl.uniform1i(at['uScene'], 0);
    gl.uniform1i(at['uMap'], 1);
    gl.uniform2f(at['uSize'], this.scene.width, this.scene.height);
    gl.uniform1f(at['uTime'], this.time);
    gl.uniform1f(at['uLevel'], level);
    gl.uniform1f(at['uSlosh'], this.state.slosh);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private randomSpot(): [number, number, number, number] {
    const [cx, cy, r] = this.orbCenter();
    const x = cx + (Math.random() - 0.5) * r * 2.4, y = cy + (Math.random() - 0.5) * r * 1.6;
    return [x, y, x, y];
  }

  private rise(dt: number, level: number): void {
    this.risers.forEach((b, i) => {
      b.y -= b.speed * dt;
      if (b.y > level + b.size) return;
      /* al llegar arriba revienta y deja su onda */
      if (this.state.level < 0.01) this.push(b.x, level + 4, b.x, level + 4, 10, 0.25);
      this.risers[i] = this.riser(0.9);
    });
  }

  private pass(program: Program, target: Target | null): Program {
    const gl = this.gl;
    gl.useProgram(program.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null);
    gl.viewport(0, 0, target?.w ?? this.canvas.width, target?.h ?? this.canvas.height);
    return program;
  }

  private simUniforms({ at }: Program): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sim[0].texture);
    gl.uniform1i(at['uSim'], 0);
    if (at['uTexel']) gl.uniform2f(at['uTexel'], 1 / this.sim[0].w, 1 / this.sim[0].h);
  }

  private splash(drop: Drop): void {
    const gl = this.gl;
    const { at } = this.pass(this.programs.drop, this.sim[1]);
    this.simUniforms(this.programs.drop);
    gl.uniform2f(at['uSize'], this.scene.width, this.scene.height);
    gl.uniform4f(at['uSegment'], drop.x0, drop.y0, drop.x1, drop.y1);
    gl.uniform1f(at['uRadius'], drop.radius);
    gl.uniform1f(at['uForce'], drop.force);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.sim.reverse();
  }

  private wave(): void {
    this.pass(this.programs.wave, this.sim[1]);
    this.simUniforms(this.programs.wave);
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
    this.sim.reverse();
  }

  private drawScene(level: number): void {
    const gl = this.gl, t = this.time, s = this.sprites;
    this.pass(this.programs.sprite, this.sceneTarget!);
    gl.uniform2f(this.programs.sprite.at['uSize'], this.scene.width, this.scene.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.programs.sprite.at['uTex'], 0);
    gl.enable(gl.BLEND);
    this.sprite(s.base);
    this.turbine(0);

    /* mismos ritmos que @keyframes float y bob */
    const float = -8 * (1 - Math.cos((t * Math.PI * 2) / 6));
    const [rx, ry] = this.scene.root;
    const shake = this.state.wobble * Math.sin((1 - this.state.wobble) * 19);
    this.sprite(s.orb, { dy: float });
    this.sprite(s.leaves[0], { dy: float, turn: -shake * 0.075, px: rx, py: ry });
    this.sprite(s.leaves[1], { dy: float, turn: shake * 0.1, px: rx, py: ry });
    this.sprite(s.leaves[2], { dy: float, turn: -shake * 0.045, sy: 1 - shake * 0.03, px: rx, py: ry });
    this.sprite(s.shine, { dy: float });
    this.turbine(1);
    s.bubbles.forEach((b, i) => {
      const k = (1 - Math.cos(((t + i * 2) * Math.PI * 2) / 7)) / 2 - (1 - Math.cos((i * 2 * Math.PI * 2) / 7)) / 2;
      this.sprite(b, { dx: 4 * k, dy: -10 * k });
    });
    for (const b of this.risers) {
      if (b.y < level + b.size) continue;
      const k = b.size / 24;
      this.sprite(s.bubble, { dx: b.x + Math.sin(t * 1.7 + b.phase) * 5, dy: b.y, sx: k, sy: k, alpha: 0.85 });
    }
    gl.disable(gl.BLEND);
  }

  private turbine(i: number): void {
    const layers = this.sprites.turbines[i], info = this.scene.turbines[i];
    if (!layers) return;
    this.sprite(layers.tower);
    this.sprite(layers.rotor, { turn: info.angle + (this.time * Math.PI * 2) / info.period, px: info.hub[0], py: info.hub[1] });
  }

  private sprite(layer: Sprite, o: { dx?: number; dy?: number; turn?: number; sx?: number; sy?: number; px?: number; py?: number; alpha?: number } = {}): void {
    const gl = this.gl, { at } = this.programs.sprite, dx = o.dx ?? 0, dy = o.dy ?? 0;
    gl.bindTexture(gl.TEXTURE_2D, layer.texture);
    gl.uniform4f(at['uRect'], layer.x + dx, layer.y + dy, layer.w, layer.h);
    gl.uniform2f(at['uPivot'], (o.px ?? layer.x) + dx, (o.py ?? layer.y) + dy);
    gl.uniform3f(at['uTurn'], o.turn ?? 0, o.sx ?? 1, o.sy ?? 1);
    gl.uniform1f(at['uAlpha'], o.alpha ?? 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
