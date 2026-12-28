/* dibuja la lechuga con WebGL puro (sin librerías) ✿ */
import { buildLettuce } from './lettuce-geometry';

const VERT = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec4 aLeaf;
uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec4 vLeaf;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vNormal = mat3(uModel) * aNormal;
  vLeaf = aLeaf;
  gl_Position = uProj * uView * w;
}`;

const FRAG = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec4 vLeaf;
uniform vec3 uEye;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float u = vLeaf.x, v = vLeaf.y, layer = vLeaf.z, rnd = vLeaf.w;
  float av = abs(v);
  // color: base clarita, verde medio, punta oscura (más en las hojas de afuera)
  vec3 pale = vec3(0.90, 0.96, 0.66);
  vec3 mid = mix(vec3(0.64, 0.88, 0.32), vec3(0.52, 0.82, 0.26), rnd);
  vec3 deep = mix(vec3(0.30, 0.62, 0.14), vec3(0.22, 0.52, 0.11), rnd);
  vec3 col = mix(pale, mid, smoothstep(0.0, 0.45, u + 0.25 * av));
  col = mix(col, deep, smoothstep(0.35, 1.0, u * 0.7 + av * 0.45) * (0.25 + 0.75 * layer));
  col = mix(col, pale * vec3(0.98, 1.0, 0.85), (1.0 - layer) * 0.45);
  // nervios: central y laterales
  float rib = 1.0 - smoothstep(0.0, 0.07 * (1.1 - u * 0.6), av);
  float lat = abs(fract(u * 6.5 - av * 2.4 + rnd) - 0.5);
  float side = (1.0 - smoothstep(0.0, 0.05, lat)) * smoothstep(0.08, 0.3, av) * (1.0 - smoothstep(0.7, 0.98, av));
  col = mix(col, pale, rib * 0.75 * (1.0 - u * 0.5));
  col = mix(col, pale, side * 0.22);
  // textura orgánica (manchitas suaves)
  float n = noise(vec2(u * 28.0, v * 14.0) + rnd * 40.0);
  col *= 0.92 + 0.16 * n;

  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uEye - vWorld);
  vec3 L = normalize(vec3(0.45, 0.85, 0.55));
  vec3 L2 = normalize(vec3(-0.6, 0.3, -0.4));
  float diff = max(dot(N, L), 0.0);
  float fill = max(dot(N, L2), 0.0) * 0.25;
  vec3 hemi = mix(vec3(0.22, 0.32, 0.18), vec3(0.78, 0.9, 0.95), N.y * 0.5 + 0.5);
  // luz que atraviesa la hoja (se ve como lechuga de verdad a contraluz)
  float trans = pow(max(dot(-N, L), 0.0), 1.5) * 0.55;
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 36.0) * 0.22;
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.18;
  float ao = mix(0.42, 1.0, smoothstep(0.0, 0.55, u)) * mix(0.7, 1.0, layer);
  vec3 lit = col * (hemi * 0.72 + diff * 0.85 + fill) * ao;
  lit += col * vec3(0.85, 1.0, 0.45) * trans * ao;
  lit += vec3(0.95, 1.0, 0.9) * spec + vec3(0.8, 0.95, 0.7) * rim * ao;
  gl_FragColor = vec4(pow(lit, vec3(0.92)), 1.0);
}`;

type Mat = Float32Array;
const persp = (fov: number, asp: number, n: number, f: number): Mat => {
  const t = 1 / Math.tan(fov / 2);
  return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
};
const lookAt = (e: number[], c: number[]): Mat => {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
  let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = zz, xy = 0, xz = -zx; // up = (0,1,0)
  l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
};
const model = (yaw: number, pitch: number): Mat => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // rotX(pitch) * rotY(yaw), con el centro un poco arriba para que gire sobre sí misma
  return new Float32Array([cy, sp * sy, -cp * sy, 0, 0, cp, sp, 0, sy, -sp * cy, cp * cy, 0, 0, 0, 0, 1]);
};

export class LettuceRenderer {
  private gl: WebGLRenderingContext;
  private prog!: WebGLProgram;
  private count = 0;
  private uModel!: WebGLUniformLocation | null;
  private uProj!: WebGLUniformLocation | null;
  private buffers: WebGLBuffer[] = [];
  private readonly eye = [0, 1.4, 2.1];

  static create(canvas: HTMLCanvasElement): LettuceRenderer | null {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    try {
      return new LettuceRenderer(canvas, gl);
    } catch {
      return null;
    }
  }

  private constructor(private canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link');
    this.prog = p;
    gl.useProgram(p);

    const mesh = buildLettuce();
    const attr = (name: string, data: Float32Array, size: number) => {
      const b = gl.createBuffer()!;
      this.buffers.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(p, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    attr('aPos', mesh.positions, 3);
    attr('aNormal', mesh.normals, 3);
    attr('aLeaf', mesh.leafData, 4);
    const ib = gl.createBuffer()!;
    this.buffers.push(ib);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    this.count = mesh.indices.length;

    this.uModel = gl.getUniformLocation(p, 'uModel');
    this.uProj = gl.getUniformLocation(p, 'uProj');
    gl.uniformMatrix4fv(gl.getUniformLocation(p, 'uView'), false, lookAt(this.eye, [0, 0.24, 0]));
    gl.uniform3fv(gl.getUniformLocation(p, 'uEye'), this.eye);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
    this.gl.useProgram(this.prog);
    this.gl.uniformMatrix4fv(this.uProj, false, persp(0.62, w / h, 0.1, 20));
  }

  render(yaw: number, pitch: number): void {
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.uModel, false, model(yaw, pitch));
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
  }

  dispose(): void {
    this.buffers.forEach((b) => this.gl.deleteBuffer(b));
    this.gl.deleteProgram(this.prog);
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
