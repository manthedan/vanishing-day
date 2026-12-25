// All sound is made here from filtered noise: wind, leaves, rain and water, in the amounts each world asks for (def.sound = { wind, leaves, rain, water }).
import { mix, random } from './gl.js';
const KINDS = { low: ['lowpass', 320, .4], hush: ['bandpass', 2600, .6], leaves: ['bandpass', 5200, .5], rain: ['highpass', 3400, .3], water: ['bandpass', 520, 1.1] };
export class Sound {
  // 'off', 'on', or in between the answer that the browser still owes us: may it be heard? A click takes back what was asked for, there and then, and an answer to that no longer counts.
  is = 'off'; #a = null;
  async toggle() {
    if (this.is !== 'off') { this.is = 'off'; return false; }
    if (!this.#a) {
      const A = new (window.AudioContext || window.webkitAudioContext)(), n = A.sampleRate * 6, b = A.createBuffer(2, n, A.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), r = random(c + 1); let x = 0; for (let i = 0; i < n; i++) { x = x * .97 + (r() * 2 - 1) * .24; d[i] = x; } for (let i = 0; i < 9000; i++) d[i] = mix(d[n - 9000 + i], d[i], i / 9000); }
      const src = A.createBufferSource(); src.buffer = b; src.loop = true; src.loopEnd = 6 - 9000 / A.sampleRate; const master = A.createGain(); master.gain.value = 0; master.connect(A.destination); const ch = {};
      for (const [k, [type, f, q]] of Object.entries(KINDS)) { const B = A.createBiquadFilter(), G = A.createGain(); B.type = type; B.frequency.value = f; B.Q.value = q; G.gain.value = 0; src.connect(B); B.connect(G); G.connect(master); ch[k] = { B, G }; }
      this.#a = { A, master, ch }; src.start();
    }
    const ask = this.is = this.#a.A.resume(); try { await ask; if (this.is === ask) this.is = 'on'; } catch (e) { if (this.is === ask) { this.is = 'off'; throw e; } } return this.is === 'on';
  }
  // One soft tone over all that, when sound is on: f hertz, for so many seconds, after a while.
  note(f, long = 1.6, loud = .1, wait = 0, type = 'sine') {
    if (!this.#a || this.is !== 'on') return; const { A } = this.#a, t = A.currentTime + wait, o = A.createOscillator(), G = A.createGain(); o.type = type; o.frequency.value = f; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(loud, t + .02); G.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(G); G.connect(A.destination); o.start(t); o.stop(t + long + .05);
  }
  // near: 0..1, how much of the world can be heard from here.
  play(want = {}, near = 0, T = 0) {
    if (!this.#a) return; const { A, master, ch } = this.#a, t = A.currentTime, g = .5 + .3 * Math.sin(T * .37) + .2 * Math.sin(T * .91 + 1), { wind = 0, leaves = 0, rain = 0, water = 0 } = want, set = (p, v) => p.setTargetAtTime(v, t, .5);
    set(master.gain, this.is === 'on' ? .55 * near : 0); set(ch.low.G.gain, wind * (.35 + .5 * g)); set(ch.low.B.frequency, 220 + 260 * g); set(ch.hush.G.gain, wind * (.12 + .75 * g * g)); set(ch.leaves.G.gain, leaves * (.25 + 1.1 * g * g)); set(ch.rain.G.gain, rain * (1.5 + .3 * g)); set(ch.water.G.gain, water * (.5 + .35 * Math.sin(T * 1.3) + .15 * Math.sin(T * 3.1)));
  }
}
