// Runs after the probe and before the museum, when the page is opened with ?othercard: a graphics card that rounds the way a Mac does (bug 20). It keeps depth as a 32-bit float, and every corner of everything drawn lands up to 2.4e-7 nearer
// than it was told to (four of the last steps a 32-bit number has), by an amount that changes with the slightest turn of the head. Whatever only looks right because two depths come out exactly alike no longer does.
(() => {
  const G = WebGL2RenderingContext.prototype, source = G.shaderSource, MAIN = /void\s+main\s*\(\s*(void)?\s*\)/;
  window.probe.other = 0;                                             // how many programs were changed, to be sure that there is an other card
  G.shaderSource = function (o, t) {
    if (this.getShaderParameter(o, this.SHADER_TYPE) === this.VERTEX_SHADER && MAIN.test(t)) {
      window.probe.other++; t = t.replace(MAIN, 'void main_()') + `
float hair_(vec2 p) { uvec2 u = floatBitsToUint(p); uint h = (u.x * 1597334677u) ^ (u.y * 3812015801u); h = (h ^ (h >> 16u)) * 2246822519u; h ^= h >> 13u; return float(h & 65535u) / 65535.; }
void main() { main_(); gl_Position.z -= gl_Position.w * 2.4e-7 * hair_(gl_Position.xy); }`;
    }
    return source.call(this, o, t);
  };
  for (const [k, i] of [['renderbufferStorage', 1], ['renderbufferStorageMultisample', 2]]) { const store = G[k]; G[k] = function (...a) { if (a[i] === this.DEPTH24_STENCIL8) a[i] = this.DEPTH32F_STENCIL8; return store.apply(this, a); }; }
})();
