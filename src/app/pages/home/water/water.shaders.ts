/* shaders del agua de la portada (WebGL 2)
   orden por cuadro: escena -> simulación de ondas -> displacement map -> agua final */

export const QUAD_VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

/* escena: cada capa (fondo, burbuja, hojas, aspas...) es un rectángulo con textura */
export const SPRITE_VERT = `#version 300 es
in vec2 aPos;
uniform vec2 uSize;
uniform vec4 uRect;
uniform vec2 uPivot;
uniform vec3 uTurn; /* ángulo, escala x, escala y */
out vec2 vUv;
void main() {
  vUv = aPos * .5 + .5;
  vec2 p = (uRect.xy + vUv * uRect.zw - uPivot) * uTurn.yz;
  float c = cos(uTurn.x), s = sin(uTurn.x);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + uPivot;
  vec2 clip = p / uSize * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
}`;

export const SPRITE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uAlpha;
out vec4 color;
void main() { color = texture(uTex, vUv) * uAlpha; }`;

/* gota o estela: hunde la superficie a lo largo del recorrido del cursor */
export const DROP_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSim;
uniform vec2 uSize;
uniform vec4 uSegment; /* desde (xy) hasta (zw), en px */
uniform float uRadius;
uniform float uForce;
out vec4 color;
void main() {
  vec4 w = texture(uSim, vUv);
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uSize;
  vec2 ab = uSegment.zw - uSegment.xy;
  float k = clamp(dot(p - uSegment.xy, ab) / max(dot(ab, ab), .001), 0., 1.);
  float d = length(p - uSegment.xy - ab * k) / uRadius;
  w.r = clamp(w.r - uForce * exp(-d * d), -1.6, 1.6);
  color = w;
}`;

/* ecuación de onda: r = altura del agua, g = velocidad */
export const WAVE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSim;
uniform vec2 uTexel;
out vec4 color;
void main() {
  vec4 w = texture(uSim, vUv);
  float around = (texture(uSim, vUv + vec2(uTexel.x, 0.)).r + texture(uSim, vUv - vec2(uTexel.x, 0.)).r
                + texture(uSim, vUv + vec2(0., uTexel.y)).r + texture(uSim, vUv - vec2(0., uTexel.y)).r) * .25;
  w.g = (w.g + (around - w.r) * 1.2) * .991;
  w.r = (w.r + w.g) * .9985;
  color = w;
}`;

/* displacement map: rg = hacia dónde se dobla la imagen, b = altura */
export const MAP_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSim;
uniform vec2 uTexel;
out vec4 color;
float h(vec2 o) { return texture(uSim, vUv + o * uTexel).r; }
void main() {
  float l = h(vec2(-1., 0.)), r = h(vec2(1., 0.)), u = h(vec2(0., 1.)), d = h(vec2(0., -1.));
  color = vec4(r - l, d - u, h(vec2(0.)), 1.);
}`;

export const WATER_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uMap;
uniform vec2 uSize;
uniform float uTime;
uniform float uLevel;  /* altura de la línea de agua, px desde arriba */
uniform float uSlosh;  /* agitación mientras se llena */
out vec4 color;

vec3 scene(vec2 p) { return texture(uScene, vec2(p.x / uSize.x, 1. - p.y / uSize.y)).rgb; }

float caustics(vec2 p, float t) {
  vec2 q = p * .017;
  for (int i = 0; i < 3; i++) q += vec2(sin(q.y * 1.7 + t), cos(q.x * 1.5 - t * .8)) * .6;
  float a = 1. - abs(sin(q.x * 1.3 + q.y * .6)), b = 1. - abs(sin(q.y * 1.4 - q.x * .5 + 1.7));
  return pow(a, 5.) * pow(b, 2.) + pow(b, 5.) * pow(a, 2.);
}

void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uSize;
  float t = uTime;

  float bump = texture(uMap, vec2(vUv.x, 1. - clamp(uLevel / uSize.y, 0., 1.))).b;
  float line = uLevel + sin(p.x * .011 + t * 1.1) * 2.6 + sin(p.x * .026 - t * 1.5) * 1.5 - clamp(bump * 16., -14., 14.)
             + uSlosh * (sin(p.x * .009 + t * 3.1) * 13. + sin(p.x * .021 - t * 4.3) * 6.);
  float depth = p.y - line;
  float under = smoothstep(-.8, .8, depth);

  vec2 slope = texture(uMap, vUv).rg;
  vec2 bend = slope * 125.;
  bend *= 19. / (19. + length(bend) * .55);
  vec2 swell = vec2(sin(p.y * .021 + t * .9) + sin(p.y * .038 - t * 1.2 + p.x * .008), cos(p.x * .017 + t * .8)) * .75;
  vec2 shift = (bend + swell) * under;

  /* la luz se separa un poquito en los bordes de cada onda */
  vec3 wet = vec3(scene(p + shift - bend * .1 * under).r, scene(p + shift).g, scene(p + shift + bend * .1 * under).b);

  float deep = clamp(depth / uSize.y, 0., 1.);
  vec3 tint = mix(vec3(.79, .955, .985), vec3(.56, .87, .925), smoothstep(0., .95, deep));
  float web = caustics(p + bend * 2.5, t * .55) * mix(.05, .2, deep * deep);
  float slant = p.x + p.y * .5;
  float rays = pow(.5 + .5 * sin(slant * .0105 + sin(t * .2) * 1.5), 3.) * (.6 + .4 * sin(slant * .031 - t * .35));
  float shade = dot(slope, normalize(vec2(-.6, -.8)));

  vec3 water = wet * tint * (1. + web + rays * .15 * (1. - deep) + clamp(shade * 2.2, -.2, .16));
  float bright = dot(wet, vec3(.3, .59, .11));
  water += smoothstep(.05, .3, shade) * .42 * bright;
  water += vec3(.55, .9, 1.) * exp(-max(depth, 0.) / 16.) * .13;

  vec3 result = mix(scene(p), water, under);
  result = mix(result, vec3(1.), .8 * exp(-depth * depth / 2.6));
  color = vec4(min(result, 1.), 1.);
}`;
