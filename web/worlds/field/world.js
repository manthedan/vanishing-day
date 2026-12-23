// Vincent van Gogh, Wheatfield with Crows. A field of wheat under a black-blue sky, with three paths and a flock of crows.
import { clamp, mix, ease, random } from '../../engine/gl.js';
const X0 = -64, Z0 = -44, EXT = 128;                                   // the ground map covers this square, in metres
const map = `
vec2 mapAt(vec2 xz) { return (xz - vec2(${X0}., ${Z0}.)) / ${EXT}.; }   // ground.png, top half: signed distance to a path, path direction. Bottom half: grass on the path, bushes, grass
`;
const height = (x, z) => { const r = Math.hypot(x, z); return 3 * ease(26, 96, r) + .55 * clamp((r - 14) / 30, 0, 1) * Math.sin(x * .09 + 1.3) * Math.sin(z * .07 + .4); };

export default {
  whole: true,          // painting.jpg has had things lifted out of it, so across the hall show flat.jpg
  about: {
    who: 'Vincent van Gogh', title: 'Wheatfield with Crows', when: 'Auvers-sur-Oise, July 1890',
    lines: ['Oil on double-square canvas, here nearly five', 'times its real size. Van Gogh Museum, Amsterdam.', '', 'Please touch the art. Step over the frame', 'and follow the green path.'],
    credit: 'Scan: Van Gogh Museum, Amsterdam (Vincent van Gogh Foundation).',
  },
  frame: { H: 759, HOR: 318, HW: 2.4 },
  files: { sprites: 'sprites.webp' },
  height, lift: .5, sound: { wind: 1 }, light: [1, .98, .94],
  terrain: `float r = length(p); return 3. * smoothstep(0., 1., (r - 26.) / 70.) + .55 * clamp((r - 14.) / 30., 0., 1.) * sin(p.x * .09 + 1.3) * sin(p.y * .07 + .4);`,
  tone: map + `vec3 tone(vec3 X) {
    vec2 m = mapAt(X.xz); float sd = all(greaterThan(m, vec2(.01))) && all(lessThan(m, vec2(.99))) ? texture(uGround, vec2(m.x, m.y * .5)).r * 8. - 4. : 4.;
    return mix(vec3(.55, .33, .20), vec3(.71, .62, .09), smoothstep(-.1, .3, sd));
  }`,
  lay: map + `void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    vec2 m = mapAt(xz); vec3 A = vec3(1., 1., .5), B = vec3(0); float gy = s.y;
    if (all(greaterThan(m, vec2(.004))) && all(lessThan(m, vec2(.996)))) { float my = clamp(m.y, .001, .999) * .5; A = textureLod(uGround, vec2(m.x, my), 0.).rgb; B = textureLod(uGround, vec2(m.x, my + .5), 0.).rgb; }
    float sd = A.r * 8. - 4. + (e.y - .5) * .12, ta = .5 * atan(A.b * 2. - 1., A.g * 2. - 1.), far = smoothstep(9., 21., d + (k.z - .5) * 8.); vec3 tangent = vec3(sin(ta), 0., cos(ta));
    s.toward = mix(vec3(1.), vec3(1.06, .98, .8), vnoise(xz * .13) - .3);
    if (sd < 0.) {                                                     // on a path: strokes run along it
      s.heff = 1.7; s.y = gy + .02; s.ax = normalize(tangent + vec3(e.z - .5, 0., k.y - .5) * .13); s.L *= 1.9; s.thin = .62; s.shade = .97;
      float grassy = smoothstep(.30, .62, B.r + (vnoise(xz * 1.3) - .5) * .3) * .93, pale = smoothstep(.36, .6, vnoise(vec2(dot(xz, tangent.xz) * .35, dot(xz, vec2(tangent.z, -tangent.x)) * 3.)));
      if (h.z < grassy) s.grp = G_path_green; else if (h.z < grassy + (1. - grassy) * mix(.12, .92, pale)) s.grp = G_path_light; else s.grp = G_path_brown;
      if (sd > -.18 && k.x < .5) s.grp = G_path_brown;
      if (B.b > .5) { s.grp = G_path_green; s.ax = normalize(vec3(.1, 1., .1)); }
      return;
    }
    float worn = trodden(xz);                                           // the wheat is flattened in front of the pictures that stand in this field
    if (worn > .5 + (e.z - .5) * .3) { s.heff = 1.7; s.y = gy + .03 + .1 * k.y; s.ax = normalize(vec3(k.x - .5, .06, k.z - .5)); s.thin = .7; s.L *= 1.1; s.grp = h.z < .5 ? G_path_light : h.z < .8 ? G_wheat_up : G_path_green; s.shade = .94; return; }
    if (uMode == 0) s.g *= smoothstep(0., .6, uP.z / K);               // on the way up to the picture his own wheat and grass are all there is; ours only from where he stood
    float crop = clamp(sd / .55, 0., 1.) * (1. - .8 * worn), top = .95 * crop, up = 1. - .8 * k.y * k.y * (1. - .6 * far); s.flat_ = false; s.heff = .9 + .9 * (1. - smoothstep(.3, 1.2, sd));
    s.phi = mix(-.35, 1.05, smoothstep(.22, .62, vnoise(xz * .09 + 5.))) + (e.x - .5) * .5;            // which way this patch of crop leans
    if (B.g > .5) { s.grp = G_bush; top = .6 * crop; s.L *= .95; }
    else if (B.b > .5) { s.grp = G_path_green; top = .12; s.L *= .8; }
    else {
      float red = mix(.012, .19, smoothstep(9., 17., d)), dark = .012 + .13 * (1. - smoothstep(.0, 1.1, sd)) * (1. - far) + .07 * smoothstep(.62, .8, vnoise(xz * .4 + 9.));
      if (h.z < red) { s.grp = G_wheat_red; s.bias = .25; s.L *= .72; s.phi += .5; }
      else if (h.z < red + dark) { s.grp = far > .5 ? G_wheat_dab : G_wheat_dark; s.bias = .1; s.thin = .6; s.L *= 1.15; }
      else if (h.z < red + dark + .24) { s.grp = G_wheat_broad; s.L *= 1.4; s.bias = -.3; up *= .8; s.shade = .93; }
      else s.grp = far > .5 ? G_wheat_dab : G_wheat_up;
    }
    s.y = gy + max(top * up, .04); float low = 1. - up; s.shade *= mix(1.05, .66, low * smoothstep(14., 3., d)); s.sway = 1. - far * .5;
    vec2 to = xz - uP.xz; if (d < 1.1) { s.xz += to / max(d, .05) * (1.1 - d) * .55; s.g *= smoothstep(.25, .8, d); }   // the crop parts round you
    s.phi = mix(s.phi, 1.5708 + (k.x - .5) * .9, far);
  }`,

  // ---------- crows ----------
  setup(w) {
    const { D } = w; w.state.flight = 0;
    w.state.flock = w.scene.crows.map(([x0, y0, x1, y1, u0, v0, u1, v1, behind], i) => {
      const r = random(100 + i), wd = (x1 - x0) * D.W, h = (y1 - y0) * D.H, cx = (x0 + x1) / 2 * D.W, cy = (y0 + y1) / 2 * D.H, z = Math.min(clamp(D.F * .95 / wd, 8.5, 52), behind * .93);
      return { home: [(cx - 800) / D.F * z, D.EYE + (D.HOR - cy) / D.F * z, z], w: wd / D.F * z, h: h / D.F * z, uv: [u0, v0, u1, v1], wait: r() * 5 + z * .06, rate: 6.5 + r() * 3, ph: r() * 6.28, R: 9 + r() * 20, up: 3.2 + r() * 8, sp: (.16 + r() * .12) * (r() < .8 ? 1 : -1), wob: r() * 6.28, r1: r(), r2: r() };
    });
    w.spriteData = new Float32Array(w.state.flock.length * 12);
  },
  reset(w) { w.state.flight = 0; },
  step(w, dt, me, calm) {                                              // they lift off once somebody is in the field
    const s = w.state; if (me) s.flight += dt; const T = s.flight, right = me?.right ?? [1, 0, 0];
    s.flock.forEach((c, i) => {
      const k = ease(0, 9, T - c.wait), glide = Math.sin(T * .7 + c.wob) > .35 ? .25 : 1; let p = c.home, roll = 0, flap = 0;
      if (k > 0) {
        const at = (t) => { const a = t * c.sp * calm + c.ph, r = c.R + 4 * Math.sin(t * .23 + c.wob); return [Math.sin(a) * r + 3 + 5 * Math.sin(t * .11 + c.r1 * 6), c.up + 1.2 * Math.sin(t * .4 + c.wob), 19 + Math.cos(a) * r * 1.15]; };
        const a = at(T), b = at(T + .1); p = c.home.map((h, j) => mix(h, a[j], k)); p[1] += Math.sin(k * Math.PI) * 1.4;
        const vx = (b[0] - a[0]) * right[0] + (b[2] - a[2]) * right[2]; roll = clamp(-vx * .5, -.45, .45) * k;
        c.beat = (c.beat || 0) + dt * c.rate * glide; flap = (Math.sin(c.beat * 1.9 + c.ph) * .7 + .12) * Math.min(1, k * 14) * (glide < 1 ? .4 : 1);
      }
      const z = mix(1, clamp(1.15 / c.w, .7, 1.6), k); w.spriteData.set([p[0], p[1], p[2], flap, c.w * z, c.h * z, roll, k > 0 ? 1 : 0, ...c.uv], i * 12);
    });
    w.updateSprites();
  },

  // A guided walk: seconds, x, z, yaw, pitch.
  tour: [[0, .7, -4.1, -.075, -.02], [4, .1, -1.4, -.01, -.01], [7, 0, 0, 0, 0], [9.5, 0, 0, 0, 0], [13.5, -.1, 3.3, 0, -.02], [18, .0, 6.4, .06, .0], [23, 1.1, 9.4, -.1, .06], [28, 1.5, 12.8, -.75, .16], [32.5, 1.45, 14.6, -1.75, .1], [37, 1.4, 15.6, -3.0, -.03], [42, 1.35, 15.8, -3.2, -.03],
    [47, 1.3, 16.6, -4.6, .12], [52, 1.25, 19.5, -6.1, .04], [59, .7, 27, -6.5, .02], [66, -3, 35, -6.85, .03], [73, -8, 41.5, -6.7, .05]],
};
