// Haze, steam and rain. There is no fog here: the air is made of torn pieces of Turner's sky (veils.webp), half transparent, hanging at many depths. They thin out as you walk into them and close again behind you.
import { terrain, land, TX } from './place.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647 ^ 0x9E3779B9); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const MOST = 900, WIND = [-.62, -.78, -.12];                    // rain falls from the upper right, as he dragged it
const COLS = 4, ROWS = 6;                                              // tiles: 0-11 veils, 12-19 steam, 20-23 rain

export const veilShader = (sh, D) => [sh.common(D, terrain) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2;   // place, how thick | width, height, turn, tile | colour, how near it may come
out vec2 vUV; out vec3 vTint, vW; out float vA, vUp;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vec2(0); vTint = vec3(1); vW = vec3(0); vA = vUp = 0.; vec3 X = a0.xyz; if (cut(X) || (uMode == 0 && X.z < ZC + .4)) return;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl, v = toView(C); if (v.z < .3 * uK) return;
  float c = cos(a1.z), s = sin(a1.z); vec2 off = vec2(q.x * a1.x * c - q.y * a1.y * s, q.x * a1.x * s + q.y * a1.y * c) * .5;
  gl_Position = projCard(C, off * fl, 0.); vW = X + uR * off.x + uU * off.y; vA = a0.w * smoothstep(a2.w * .3, a2.w, v.z / fl); vUp = (X.y + off.y * uU.y - terrain(X.xz)) / (1. + a1.y * .28) + .06;
  int t = int(a1.w); vUV = (vec2(t % ${COLS}, t / ${COLS}) + vec2(q.x * .495 + .5, .5 - q.y * .495)) / vec2(${COLS}., ${ROWS}.); vTint = a2.rgb;
}`, sh.common(D) + `
uniform sampler2D uExtra; in vec2 vUV; in vec3 vTint, vW; in float vA, vUp; out vec4 o;
void main() {
  vec4 t = texture(uExtra, vUV); float X = vW.x - ${TX} * vW.z, wall = min(abs(X - 2.) - .5, abs(X - 8.55) - .55), brick = smoothstep(.3, -.7, vW.y) * smoothstep(-28., -22., vW.z) * smoothstep(66., 60., vW.z);     // nothing hangs in the brickwork: a veil thins out before it meets a wall
  float a = t.a * vA * smoothstep(0., 1., vUp) * mix(1., smoothstep(0., 2.2, wall), brick); if (a < .006) discard; o = vec4(min(t.rgb * vTint, 1.), a);
}`];

// Rain: each streak is one long drag, laid along the slant, held, and lifted; then the next one somewhere else.
export const rainShader = (sh, D, air) => [sh.common(D, terrain) + land + air + `
out vec2 vUV; out vec3 vTint; out float vA, vWipe;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vec2(0); vTint = vec3(1); vA = vWipe = 0.; vHaze = vec4(0); int id = gl_InstanceID; vec3 h = hash3(ivec3(id, 11, 5)); float t = uTime * mix(.55, 1.15, h.x) + h.y * 9., ph = fract(t); vec3 e = hash3(ivec3(id, int(t), 3)), k = hash3(ivec3(id, int(t), 8));
  vec3 box = id % 3 == 0 ? vec3(60., 26., 60.) : vec3(26., 14., 26.), base = e * box, X = base + box * floor((uP - base) / box + .5), W = normalize(vec3(${WIND.join(', ')})); X += W * (ph - .5) * box.y * .22;
  vec3 v = toView(X); float d = length(v); if (v.z < 1.2 || cut(X) || (uMode == 0 && X.z < ZC + .5) || uT < .95) return;
  if (X.y < terrain(X.xz) || (onBridge(X.xz) && X.y < -2.6 && uP.y < -2.) || k.x < uOpen * .93) return;
  vec2 a = vec2(dot(W, uR), dot(W, uU)) - v.xy / v.z * dot(W, uFw); float al = length(a); a /= max(al, 1e-3); float L = (id % 3 == 0 ? mix(4., 13., k.y) : mix(1.2, 4.6, k.y)) * clamp(al, .35, 1.3), wd = L * mix(.02, .07, k.z * k.z);
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., off = a * q.x * L * .5 + vec2(-a.y, a.x) * q.y * wd * .5; gl_Position = projCard(X, off, 0.);
  vA = mix(.12, mix(.16, .40, k.x), uMode == 0 ? smoothstep(.3, 3.1, uP.z / uK) : 1.) * smoothstep(0., .18, ph) * (1. - smoothstep(.55, 1., ph)) * smoothstep(1.2, 4., d) * (1. - smoothstep(box.x * .38, box.x * .5, d)); vWipe = ph * 3.2 - (q.x * .5 + .5);
  int tile = 20 + int(k.z * 3.99); vUV = (vec2(tile % ${COLS}, tile / ${COLS}) + vec2(q.x * .495 + .5, .5 - q.y * .495)) / vec2(${COLS}., ${ROWS}.);
  vec3 c = skyTo(normalize(vec3(v.x * uR + v.y * uU + v.z * uFw) + vec3(0., .25 * d, 0.))); vTint = mix(c, vec3(.93, .91, .84), .35 + .3 * k.x) * (k.y < .22 ? vec3(.66, .70, .80) : vec3(1.05));
}`, sh.common(D) + `
uniform sampler2D uExtra; in vec2 vUV; in vec3 vTint; in float vA, vWipe; out vec4 o; in vec4 vHaze;
void main() { vec4 t = texture(uExtra, vUV); float a = t.a * vA * smoothstep(0., .25, vWipe); if (a < .006) discard; o = vec4(vTint * (.8 + .4 * dot(t.rgb, vec3(.33))), a); }`];

export class Weather {
  constructor(scene, sky, dusk) { this.mean = scene.veils; this.sky = sky; this.dusk = dusk; this.puffs = []; this.data = new Float32Array(MOST * 12); this.rows = Array.from({ length: MOST }, () => new Float32Array(13)); this.n = 0; this.emit = 0; }
  // The colour of the storm in a direction, as the shaders see it. Azimuth and elevation in radians.
  colour(az, el, open, sun) {
    const at = ({ w, h, d }) => { const x = ((az / 6.2831853 + .5) % 1 + 1) % 1 * w | 0, y = clamp((90 - el * 57.3) / 96, .004, .985) * h / 2 | 0, i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const a = at(this.sky); if (open <= 0) return a; const c = Math.cos(az - sun), o = ease(0, 1, open * 2.7 - (1 - c) * .85) * mix(.72, 1, .5 + .5 * c), b = at(this.dusk); return a.map((v, i) => mix(v, b[i], o));
  }
  puff(p, v, size, life, warm, near = 1.6, soot = 0) { if (this.puffs.length < 260) this.puffs.push({ p, v, size, life, age: 0, warm, near, soot, turn: Math.random() * 6.28, spin: (Math.random() - .5) * .3, tile: 12 + Math.random() * 8 | 0 }); }
  step(dt) { for (const q of this.puffs) { q.age += dt; const slow = Math.exp(-q.age * .5); for (let i = 0; i < 3; i++) q.p[i] += (q.v[i] * slow + [-1.5, .35, -.5][i] * (1 - slow)) * dt; } this.puffs = this.puffs.filter((q) => q.age < q.life); }
  // Everything that hangs in the air as seen from V, farthest first.
  gather(V, time, { flash = 0, open = 0, sun = 0, air = 1, height, fire = null }) {
    const [px, py, pz] = V.pos, f = V.f, rows = this.rows; let n = 0; const put = (x, y, z, a, w, h, turn, tile, c, near) => {
      if (n >= MOST || a < .01) return; const dx = x - px, dy = y - py, dz = z - pz, q = dx * f[0] + dy * f[1] + dz * f[2]; if (q < .4) return; if (Math.abs(dx * V.r[0] + dz * V.r[2]) > q / V.foc[0] + w * .7) return;
      const r = rows[n++], m = this.mean[tile]; r[0] = q; r[1] = x; r[2] = y; r[3] = z; r[4] = a; r[5] = w; r[6] = h; r[7] = turn; r[8] = tile; for (let i = 0; i < 3; i++) r[9 + i] = clamp(c[i] / m[i], .3, 2.2); r[12] = near;
    };
    if (air > 0) {
      const S = 15, R = 7, ci = Math.floor(px / S), cj = Math.floor(pz / S);
      for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) for (let k = 0; k < 3; k++) {
        const a = hash(i, j, k), b = hash(i, j, k + 17), c = hash(i, j, k + 31), e = hash(i, j, k + 53); if (e < .12 + (k === 2 ? .2 : 0)) continue;
        const x = (i + a) * S + 5 * Math.sin(time * .05 * (1 + c) + b * 6), z = (j + b) * S + 4 * Math.sin(time * .04 + a * 6), d = Math.hypot(x - px, z - pz); if (d > R * S) continue;
        const y = k === 0 ? height(x, z) + 1.5 + 3 * c : k === 1 ? -3 + 5 * c : 4 + 8 * c, az = Math.atan2(x - px, z - pz), col = this.colour(az, .03 + .05 * k + .1 * c, open, sun), l = .9 + .22 * b, gold = flash * .8, breath = .72 + .28 * Math.sin(time * .11 + e * 40);
        const clear = open > 0 ? 1 - .8 * ease(0, 1, open * 2 - .5 + .6 * Math.cos(az - sun)) : 1;
        put(x, y, z, air * (.34 + .22 * c) * breath * clear * (1 + .5 * flash) * (1 - ease(R * S * .72, R * S, d)), 15 + 15 * c, 6 + 6 * a, -Math.cos(az) * (.42 + .3 * b) * (b < .8 ? -1 : .2), a * 12 | 0, col.map((v, q) => mix(v * l, [250, 233, 184][q], gold)), 13 - 5 * flash);
      }
      if (flash > .02) for (let i = 0; i < 26; i++) { const a = i * 2.4 + time * .1, d = 3.5 + 9 * hash(i, 3, 1), y = py - 1.2 + 4 * hash(i, 5, 2); put(px + Math.sin(a) * d, y, pz + Math.cos(a) * d, flash * (.4 + .35 * hash(i, 1, 7)), 5 + 6 * hash(i, 2, 2), 2.6 + 3 * hash(i, 9, 2), .6 * Math.sin(i), 12 + (i % 8), [252, 236 - 16 * (i % 3), 190 - 34 * (i % 3)], 2.4); }
    }
    for (const q of this.puffs) { const t = q.age / q.life, s = q.size * (1 + 3.4 * Math.sqrt(t)), w = q.warm * Math.exp(-q.age * 1.5), k = q.soot * (1 - .55 * t), c = [mix(mix(238, 92, k), 255, w), mix(mix(230, 78, k), 186, w), mix(mix(208, 64, k), 104, w)], g = .84 + .2 * Math.sin(q.turn * 3); put(...q.p, .8 * ease(0, .08, t) * (1 - t) ** 1.25, s * 1.7, s, q.turn + q.spin * q.age, q.tile, c.map((v) => v * mix(g, 1, w)), q.near); }
    if (fire && fire[3] > .02) for (let i = 0; i < 5; i++) { const d = Math.hypot(fire[0] - px, fire[2] - pz), far = ease(26, 80, d), b = .75 + .25 * Math.sin(time * (9 + i * 2.3) + i); if (far > 0) put(fire[0] + (hash(i, 1, 1) - .5) * 2.4, fire[1] - .4 + 1.6 * hash(i, 2, 1) + .9 * i * far * .5, fire[2] - 2.2 - i * .3, .62 * far * fire[3] * b, (2.6 + 2.4 * hash(i, 3, 1)) * (1 + far * .7), (1.6 + 1.2 * hash(i, 4, 1)) * (1 + far * .7), .5 * Math.sin(i * 2), 12 + i, i < 2 ? [255, 214, 128] : [250, 176, 92], 6); }       // far off she is a light in the smoke before she is an engine
    const list = rows.slice(0, n).sort((a, b) => b[0] - a[0]); list.forEach((r, i) => this.data.set(r.subarray(1), i * 12)); return this.n = n;
  }
}
