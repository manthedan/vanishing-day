// The frame round every picture: a moulding, two posts when it stands outdoors, and the back of the canvas.
import { gl, buffer } from './gl.js';
import { common } from './shaders.js';
export function mesh() {
  const v = [], quad = (a, b, c, d, n, m, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { for (const i of [0, 1, 2, 0, 2, 3]) v.push(...[a, b, c, d][i], ...n, m, ...uv[i]); };
  const box = (x0, y0, z0, x1, y1, z1, m) => {
    const s = (a, b) => [[0, .1], [a, .1], [a, .1 + b], [0, .1 + b]], X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
    quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], m, s(X, Y)); quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], m, s(X, Y));
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], m, s(Z, Y)); quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], m, s(Z, Y));
    quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], m, s(X, Z)); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], m, s(X, Z));
  };
  return { v, quad, box };
}
function moulding({ ZC, HW, YB, YT }) {                                // one profile swept round the opening. Each point is [distance out from the edge, z].
  const { v, quad } = mesh(), prof = [[-.02, ZC + .03], [-.02, ZC - .04], [.012, ZC - .055], [.10, ZC - .11], [.145, ZC - .10], [.17, ZC - .07], [.17, ZC + .03], [-.02, ZC + .03]];
  const at = (o, z) => [[-HW - o, YB - o, z], [HW + o, YB - o, z], [HW + o, YT + o, z], [-HW - o, YT + o, z]], out = [[0, -1], [1, 0], [0, 1], [-1, 0]]; let run = 0;
  for (let i = 0; i < prof.length - 1; i++) {
    const [o0, z0] = prof[i], [o1, z1] = prof[i + 1], len = Math.hypot(o1 - o0, z1 - z0), a = at(o0, z0), b = at(o1, z1), no = -(z1 - z0) / len, nz = (o1 - o0) / len;
    for (let s = 0; s < 4; s++) { const t = (s + 1) % 4, L = s % 2 ? YT - YB : 2 * HW, n = i === 6 ? [0, 0, 1] : [out[s][0] * no, out[s][1] * no, -nz], r0 = i === 1 ? 0 : run + .04, r1 = i === 1 ? .031 : r0 + len; quad(a[s], a[t], b[t], b[s], n, 3, [[s * 9, r0], [L + s * 9, r0], [L + s * 9, r1], [s * 9, r1]]); }
    run += len;
  }
  return v;
}
function posts({ ZC, HW, YB }) {
  const { v, quad } = mesh();
  for (const x of [-HW + .25, HW - .25]) {
    const [x0, x1, y0, y1, z0, z1] = [x - .055, x + .055, -.6, YB - .1, ZC - .06, ZC + .04], uv = [[0, .1], [2.6, .1], [2.6, .2], [0, .2]]; if (y1 < y0) continue;
    quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1], 7, uv); quad([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [0, 0, 1], 7, uv);
    quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0], 7, uv); quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], 7, uv);
  }
  return v;
}
function back({ ZC, HW, YB, YT }) {                                    // linen, and the stretcher it is nailed to
  const { v, quad, box } = mesh(), z = ZC + .012, b = Math.min(.13, HW * .12), m = (YB + YT) / 2;
  quad([-HW, YB, z], [HW, YB, z], [HW, YT, z], [-HW, YT, z], [0, 0, 1], 8, [[0, 0], [2 * HW, 0], [2 * HW, YT - YB], [0, YT - YB]]);
  for (const [x0, y0, x1, y1] of [[-HW, YB, HW, YB + b], [-HW, YT - b, HW, YT], [-HW, YB + b, -HW + b, YT - b], [HW - b, YB + b, HW, YT - b], [-b / 2, YB + b, b / 2, YT - b], [-HW + b, m - b / 2, HW - b, m + b / 2]]) box(x0, y0, z + .002, x1, y1, z + .042, 9);
  return v;
}
export const frameShader = [common(null) + `
layout(location = 0) in vec3 a0; layout(location = 1) in vec3 a1; layout(location = 2) in vec3 a2;    // position | normal | material, u, v
out vec3 vX, vN; out vec2 vUV; flat out int vM;
void main() { vX = a0; vN = a1; vUV = a2.yz; vM = int(a2.x + .5); gl_Position = proj(toView(a0)); }`, common(null) + `
uniform vec4 uLight;                                                  // light colour, and 1 when outdoors
in vec3 vX, vN; in vec2 vUV; flat in int vM; out vec4 o;
void main() {
  vec3 V = normalize(uP - vX), n = normalize(vN), col; if (dot(n, V) < 0.) n = -n;
  vec3 L = uLight.a > .5 ? normalize(vec3(-.5, .8, .5)) : normalize(vec3(.15, 3.4, -1.6));
  if (vM == 8) { float w = vnoise(vUV * vec2(190., 260.)) * .5 + vnoise(vUV * vec2(260., 190.) + 9.) * .5; col = mix(vec3(.60, .51, .38), vec3(.74, .66, .52), w) * (.86 + .14 * vnoise(vUV * 1.7)) * (.55 + .45 * max(dot(n, L), 0.)); }
  else {                                                              // waxed oak with a worn gilt edge; pale pine for the stretcher
    float grain = vnoise(vec2(vUV.x * 3., vUV.y * 130.)) * .5 + vnoise(vUV * vec2(9., 420.)) * .5;
    col = mix(vec3(.36, .24, .13), vec3(.56, .40, .22), grain); if (vUV.y < .032 && vM == 3) col = mix(vec3(.70, .53, .24), vec3(.86, .71, .38), grain); if (vM == 9) col = mix(vec3(.62, .47, .30), vec3(.74, .59, .40), grain);
    float dif = max(dot(n, L), 0.), sp = pow(max(dot(reflect(-L, n), V), 0.), 22.); col = col * (.34 + .95 * dif) + sp * (vM == 9 ? .03 : .20);
  }
  o = vec4(col * (uLight.a > .5 ? uLight.rgb * .95 : vec3(1.)), 1.);
}`];
export function buildFrame({ hung }) { const L = [3, 3, 3], b = (v) => buffer(new Float32Array(v), L, false); return { moulding: b(moulding(hung)), posts: b(posts(hung)), back: b(back(hung)) }; }
export const drawMesh = (b) => { if (!b.n) return; gl.bindVertexArray(b.a); gl.drawArrays(gl.TRIANGLES, 0, b.n); };
