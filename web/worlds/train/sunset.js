// The Fighting Temeraire, 1839: what the storm has been hiding. Turner's own strokes, stood up over the river as they look from the end of the jetty, laid from the sun outwards.
import { breathe } from '../../engine/gl.js';
import { VIEW, SUNWARD, WATER, terrain } from './place.js';
const { sin, cos } = Math, F2 = (v) => v.toFixed(5), RIGHT = [cos(SUNWARD), 0, -sin(SUNWARD)], AHEAD = [sin(SUNWARD), 0, cos(SUNWARD)];
export class Sunset {
  constructor() { this.split = 2 / 3; this.sail = 0; }
  async read({ d: p }) {                                 // the strokes come packed in a picture, three pixels each (see build_sunset.py)
    const rows = []; for (let i = 0; i < p.length; i += 12) { if (!(i % 24576)) await breathe(); const [a, b, c, e, f, g, h, k] = [p[i], p[i + 1], p[i + 2], p[i + 4], p[i + 5], p[i + 6], p[i + 8], p[i + 9]]; if (f) rows.push([(a << 4 | b >> 4) / 4095 * 1600, ((b & 15) << 8 | c) / 4095 * 1200, e / 255 * Math.PI, f * 1.2, g / 4, 4 * 110 ** (h / 255), k >> 3, k & 3, k >> 2 & 1]); }
 const pile = Array.from({ length: 80 }, () => []); for (const q of rows) pile[(q[8] ? 0 : 40) + [0, 1, 4, 3, 2][q[6]] * 8 + q[7]].push(q);       // no depth is written: later strokes simply lie over earlier ones
    await breathe(); const d = this.data = new Float32Array(rows.length * 8); let i = 0; for (const list of pile) for (const [x, y, a, l, w, z, g, layer, src] of list) { if (!(i & 4095)) await breathe(); d.set([x, y, a, l, w, z, g, layer + 4 * src], i++ * 8); } return this;
  }
  step(dt, s) { if (s.open <= 0) this.sail = 0; else this.sail += dt * s.open; }
  uniforms(u, gl, s) { gl.uniform1f(u.uSplit, this.split); gl.uniform1f(u.uSail, this.sail); }
  static shader(sh, D, air) { return [sh.common(D, terrain) + air + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1;      // centre, angle, length | width, depth, group, layer
uniform float uSail; out vec2 vUV, vQ; out float vG, vSeed, vAsp, vSoft;
const vec3 AHEAD = vec3(${AHEAD.map(F2)}), RIGHT = vec3(${RIGHT.map(F2)}), V0 = vec3(${VIEW[0]}., ${F2(WATER + 2.7)}, ${VIEW[1]}); const float F2 = 1024., HOR2 = 885.; const vec2 SIZE = vec2(1600., 1191.);
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vG = vSeed = 0.; vAsp = 3.; vHaze = vec4(0); vSoft = 0.;
  vec3 h = hash3(ivec3(gl_InstanceID, 5, 2)); float z = a1.y, back = step(4., a1.w), layer = a1.w - 4. * back; bool sky = a1.z < .5, water = a1.z == 1. || a1.z == 3.; if (sky) z = 290.;
  float edge = min(min(a0.x, SIZE.x - a0.x), a0.y * 1.2), far = distance(a0.xy, vec2(1250., 800.)) / 1500.; if (!sky) edge = min(min(a0.x, SIZE.x - a0.x), (SIZE.y - a0.y) * 1.5);
  float g = smoothstep(0., .16, uOpen * 1.5 - far - .22 * h.x - (a1.z == 2. || a1.z == 3. ? .22 : 0.)); vSoft = smoothstep(0., 1., (edge - 90. * h.y) / (sky ? 210. : 150.)) * smoothstep(0., .4, uOpen * 1.5 - far - .1 * h.x); if (a1.z == 2. || a1.z == 4.) vSoft = smoothstep(.0, .5, uOpen * 1.5 - far - .2);
  vec3 base = V0; base.xz = mix(base.xz, uP.xz, sky ? 1. : a1.z == 2. || a1.z == 3. ? .78 : 0.); vec3 X = base + (RIGHT * (a0.x - 800.) + vec3(0., HOR2 - a0.y, 0.)) * z / F2 + AHEAD * z;
  if (a1.z == 2. || a1.z == 3.) { float away = 1. - smoothstep(0., 90., uSail); X -= RIGHT * 3.2 * away * z / 55.; if (a1.z == 2.) X += AHEAD * 4. * away; if (a1.z == 2.) X.y += .05 * sin(uTime * .8 + z); }
  vec2 dir = vec2(cos(a0.z), -sin(a0.z)), nrm = vec2(dir.y, -dir.x), q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., slide = vec2(0);
  float ph = fract(uTime * mix(.03, .06, h.y) * uCalm + h.x); if ((sky || water) && layer > .5 && back < .5) { slide = dir * sign(dir.x + .001) * (ph - .5) * a0.w * (water ? .7 : .5); g *= smoothstep(0., .12, ph) * (1. - smoothstep(.88, 1., ph)); }
  vec3 v = toView(X); if (g < .01 || v.z < 1.5 || cut(X)) return; vec2 off = dir * q.x * a0.w * .5 + nrm * q.y * a1.x * .5;
  gl_Position = projCard(X, (off + slide) * z / F2, v.z * (sky ? 0. : a1.z == 4. ? .5 : a1.z == 2. ? .2 : .12));
  vec2 p = (a0.xy + vec2(off.x, -off.y)) / SIZE; vUV = clamp(p, .002, .998); if (back > .5) vUV.x += 2.; vQ = q; vG = g; vSeed = h.z; vAsp = a0.w / a1.x; vHaze = vec4(vec3(1., .94, .78), uFlash * .6);
}`, sh.common(D) + `
uniform sampler2D uExtra3; uniform float uSplit; in vec2 vUV, vQ; in vec4 vHaze; in float vG, vSeed, vAsp, vSoft; out vec4 o;
void main() {
  float br = vnoise(vec2(vQ.y * 5. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(vQ.x * vAsp * 2.2 + vSeed * 50., vQ.y * 2. + vSeed * 77.));
  float m = min(((1. - abs(vQ.x)) * vAsp - .55 * br) * 2., (1. - abs(vQ.y) - .22 * br2) * 2.); m = min(m, (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp * 2.);
  float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.) * vSoft; if (a < .03) discard;
  vec2 q = vUV.x > 1.5 ? vec2((vUV.x - 2.) * .5, mix(uSplit, 1., vUV.y)) : vec2(vUV.x, vUV.y * uSplit); vec3 c = texture(uExtra3, q).rgb; c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.12) * 1.10; o = vec4(mix(c, vHaze.rgb, vHaze.a), a);
}`]; }
}
