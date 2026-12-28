/* lechuga 3D hecha con hojas generadas (no es un modelo descargado) ✿
   cada hoja es una superficie curva: se abre hacia afuera, hace cuenco y tiene el borde ondulado */

export interface LettuceMesh {
  positions: Float32Array;
  normals: Float32Array;
  /** u (largo 0..1), v (ancho -1..1), capa (0 corazón .. 1 afuera), azar */
  leafData: Float32Array;
  indices: Uint16Array;
}

const SEG_U = 34;
const SEG_V = 18;
const SCALE = 0.57;

const rand = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export const buildLettuce = (leaves = 30, seed = 7): LettuceMesh => {
  const rnd = rand(seed);
  const vertsPerLeaf = (SEG_U + 1) * (SEG_V + 1);
  const total = leaves * vertsPerLeaf;
  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const leafData = new Float32Array(total * 4);
  const indices = new Uint16Array(leaves * SEG_U * SEG_V * 6);
  const golden = Math.PI * (3 - Math.sqrt(5));
  let ii = 0;

  for (let i = 0; i < leaves; i++) {
    const t = i / (leaves - 1); // 0 = corazón, 1 = hojas de afuera
    const jitter = rnd();
    const phi = i * golden + (rnd() - 0.5) * 0.35;
    const L = (0.32 + 0.68 * Math.pow(t, 0.75)) * (0.92 + rnd() * 0.16);
    const W = L * (0.62 + 0.28 * t);
    const elev0 = (88 - 34 * t) * (Math.PI / 180);
    const bend = (30 + 78 * Math.pow(t, 1.3)) * (Math.PI / 180);
    const cup = 0.6 * (1 - 0.5 * t);
    const ruffAmp = 0.1 + 0.08 * t;
    const ruffFreq = 11 + 7 * t + rnd() * 3;
    const ruffPhase = rnd() * Math.PI * 2;
    const r0 = 0.015 + 0.07 * t;
    const y0 = 0.16 * (1 - t);

    const radial = [Math.cos(phi), 0, Math.sin(phi)];
    const side = [-Math.sin(phi), 0, Math.cos(phi)];

    // eje central de la hoja (se integra paso a paso para que se curve)
    const axis: number[][] = [];
    const tang: number[][] = [];
    let ax = radial[0] * r0, ay = y0, az = radial[2] * r0;
    for (let a = 0; a <= SEG_U; a++) {
      const u = a / SEG_U;
      const e = elev0 - bend * Math.pow(u, 1.25);
      const T = [Math.cos(e) * radial[0], Math.sin(e), Math.cos(e) * radial[2]];
      axis.push([ax, ay, az]);
      tang.push(T);
      ax += (T[0] * L) / SEG_U; ay += (T[1] * L) / SEG_U; az += (T[2] * L) / SEG_U;
    }

    const base = i * vertsPerLeaf;
    for (let a = 0; a <= SEG_U; a++) {
      const u = a / SEG_U;
      const T = tang[a];
      // normal de la cara interna: side × T (mira hacia el centro y arriba)
      const N = [side[1] * T[2] - side[2] * T[1], side[2] * T[0] - side[0] * T[2], side[0] * T[1] - side[1] * T[0]];
      // ancho: angosto en la base, redondo cerca de la punta (como lechuga de hoja)
      // ancho: tallito angosto abajo y punta redonda, como hoja de lechuga
      const w = W * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.03 + u * 0.955)), 0.42) * (0.3 + 0.7 * Math.pow(u, 0.6));
      for (let b = 0; b <= SEG_V; b++) {
        const v = (b / SEG_V) * 2 - 1;
        const av = Math.abs(v);
        const edge = Math.pow(av, 2.2) * Math.pow(u, 0.6);
        const ruffle =
          ruffAmp * w * edge * (Math.sin(u * ruffFreq + v * 5 + ruffPhase) + 0.45 * Math.sin(u * ruffFreq * 2.3 - v * 9 + ruffPhase * 1.7));
        const bowl = cup * w * v * v;
        const lift = 0.04 * L * Math.sin(Math.PI * u) * (1 - av); // nervio central un poco alzado
        const n = bowl + ruffle - lift;
        const k = (base + a * (SEG_V + 1) + b) * 3;
        const sx = v * w * (1 - 0.18 * edge);
        positions[k] = (axis[a][0] + side[0] * sx + N[0] * n) * SCALE;
        positions[k + 1] = (axis[a][1] + side[1] * sx + N[1] * n) * SCALE;
        positions[k + 2] = (axis[a][2] + side[2] * sx + N[2] * n) * SCALE;
        const d = (base + a * (SEG_V + 1) + b) * 4;
        leafData[d] = u; leafData[d + 1] = v; leafData[d + 2] = t; leafData[d + 3] = jitter;
      }
    }

    // normales por diferencias en la malla
    const P = (a: number, b: number) => {
      const k = (base + a * (SEG_V + 1) + b) * 3;
      return [positions[k], positions[k + 1], positions[k + 2]];
    };
    for (let a = 0; a <= SEG_U; a++) {
      for (let b = 0; b <= SEG_V; b++) {
        const pu1 = P(Math.min(SEG_U, a + 1), b), pu0 = P(Math.max(0, a - 1), b);
        const pv1 = P(a, Math.min(SEG_V, b + 1)), pv0 = P(a, Math.max(0, b - 1));
        const du = [pu1[0] - pu0[0], pu1[1] - pu0[1], pu1[2] - pu0[2]];
        const dv = [pv1[0] - pv0[0], pv1[1] - pv0[1], pv1[2] - pv0[2]];
        let nx = dv[1] * du[2] - dv[2] * du[1];
        let ny = dv[2] * du[0] - dv[0] * du[2];
        let nz = dv[0] * du[1] - dv[1] * du[0];
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len; ny /= len; nz /= len;
        const k = (base + a * (SEG_V + 1) + b) * 3;
        normals[k] = nx; normals[k + 1] = ny; normals[k + 2] = nz;
      }
    }

    for (let a = 0; a < SEG_U; a++) {
      for (let b = 0; b < SEG_V; b++) {
        const p = base + a * (SEG_V + 1) + b;
        const q = p + SEG_V + 1;
        indices[ii++] = p; indices[ii++] = q; indices[ii++] = p + 1;
        indices[ii++] = p + 1; indices[ii++] = q; indices[ii++] = q + 1;
      }
    }
  }
  return { positions, normals, leafData, indices };
};
