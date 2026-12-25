// The weather is made here from filtered noise: wind, leaves, rain and water, in the amounts each world asks for (def.sound = { wind, leaves, rain, water }). The music beside it is played by music.js.
import { mix, random } from './gl.js';
import { Music } from './music.js';
const KINDS = { low: ['lowpass', 320, .4], hush: ['bandpass', 2600, .6], leaves: ['bandpass', 5200, .5], rain: ['highpass', 3400, .3], water: ['bandpass', 520, 1.1] };
export class Sound {
  // 'off', 'on', or in between the answer that the browser still owes us: may it be heard? A click takes back what was asked for, there and then, and an answer to that no longer counts.
  is = 'off'; #a = null; #blown; music = new Music();
  async toggle() {
    if (this.is !== 'off') { this.is = 'off'; setTimeout(() => { if (this.is === 'off') this.#rest(); }, 900); return false; }        // once it has faded
    // An iPhone whose switch is on silent mutes whatever a page plays, unless the page says that it is there to be listened to, as a film is.
    try { navigator.audioSession.type = 'playback'; } catch { /* no other browser has it */ }
    if (!this.#a) {
      const A = new (window.AudioContext || window.webkitAudioContext)(), n = A.sampleRate * 6, b = A.createBuffer(2, n, A.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), r = random(c + 1); let x = 0; for (let i = 0; i < n; i++) { x = x * .97 + (r() * 2 - 1) * .24; d[i] = x; } for (let i = 0; i < 9000; i++) d[i] = mix(d[n - 9000 + i], d[i], i / 9000); }
      const src = A.createBufferSource(); src.buffer = b; src.loop = true; src.loopEnd = 6 - 9000 / A.sampleRate; const master = A.createGain(); master.gain.value = 0; master.connect(A.destination); const ch = {};
      for (const [k, [type, f, q]] of Object.entries(KINDS)) { const B = A.createBiquadFilter(), G = A.createGain(); B.type = type; B.frequency.value = f; B.Q.value = q; G.gain.value = 0; src.connect(B); B.connect(G); G.connect(master); ch[k] = { B, G }; }
      this.#a = { A, master, ch }; src.start(); this.music.plug(A);
    }
    this.music.wake(true); const ask = this.is = this.#a.A.resume(); try { await ask; if (this.is === ask) this.is = 'on'; } catch (e) { if (this.is === ask) { this.is = 'off'; throw e; } } return this.is === 'on';
  }
  // One soft tone over all that, when sound is on: f hertz, for so many seconds, after a while.
  note(f, long = 1.6, loud = .1, wait = 0, type = 'sine') {
    if (!this.#a || this.is !== 'on') return; this.music.low(wait + long * .7); const { A } = this.#a, t = A.currentTime + wait, o = A.createOscillator(), G = A.createGain(); o.type = type; o.frequency.value = f; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(loud, t + .02); G.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(G); G.connect(A.destination); o.start(t); o.stop(t + long + .05);
  }
  #rest() { if (!this.#a) return; this.music.rest(); this.#a.A.suspend().catch(() => {}); }
  // Nothing is played to a page nobody sees. When it is seen again it goes on, and also after a call or another app has taken the loudspeaker: some phones allow that only inside a tap, so every tap asks.
  wake() { if (typeof this.is !== 'string') return; if (document.hidden) return this.#rest(); if (this.is === 'off') return; this.#a.A.resume().catch(() => {}); this.music.wake(); }
  // A steam whistle a long way off: three notes a little apart that swell, sag and break off, and what the fields give back of them.
  #whistle() {
    const { A, master } = this.#a, F = A.createBiquadFilter(), G = A.createGain(); F.type = 'bandpass'; F.frequency.value = 950; F.Q.value = .7; F.connect(G); G.connect(master); G.gain.value = 0;
    for (const [at, loud] of [[.1, .2], [.75, .05]]) { const t = A.currentTime + at; G.gain.setTargetAtTime(loud, t, .12); G.gain.setTargetAtTime(at > .5 ? .06 : .16, t + .6, .3); G.gain.setTargetAtTime(0, t + 1.7, at > .5 ? .7 : .09); }
    for (const f of [622, 784, 936]) { const o = A.createOscillator(), t = A.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f * .94, t); o.frequency.setTargetAtTime(f, t + .1, .09); o.frequency.setTargetAtTime(f * .95, t + 1.6, .2); o.connect(F); o.start(t); o.stop(t + 6); }
  }
  // The weather makes room for the music. place: the world the visitor is in. near: 0..1, how much of the world whose weather is wanted can be heard from here.
  play(place, want = {}, near = 0, T = 0) {
    if (!this.#a) return; this.music.play(place, this.is === 'on');
    const { A, master, ch } = this.#a, t = A.currentTime, g = .5 + .3 * Math.sin(T * .37) + .2 * Math.sin(T * .91 + 1), { wind = 0, leaves = 0, rain = 0, water = 0 } = want, set = (p, v) => p.setTargetAtTime(v, t, .5), on = this.is === 'on';
    if (want.whistle !== undefined) { if (on && want.whistle > this.#blown) this.#whistle(); this.#blown = want.whistle; }
    master.gain.setTargetAtTime(on ? .42 * near * (this.music.heard ? .5 : 1) : 0, t, on ? 1 : .2); set(ch.low.G.gain, wind * (.35 + .5 * g)); set(ch.low.B.frequency, 220 + 260 * g); set(ch.hush.G.gain, wind * (.12 + .75 * g * g)); set(ch.leaves.G.gain, leaves * (.25 + 1.1 * g * g)); set(ch.rain.G.gain, rain * (1.5 + .3 * g)); set(ch.water.G.gain, water * (.5 + .35 * Math.sin(T * 1.3) + .15 * Math.sin(T * 3.1)));
  }
}
