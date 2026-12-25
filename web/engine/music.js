// Music: in every place its own piece. It comes in a little after you do, plays to its end, leaves you alone with the weather for a while, and comes again. What is played where stands in music/programme.js.
// One <audio> element plays all of it. A phone lets a page start one only inside a tap, and remembers that for this one element: so it is started there, on a moment of silence, and is given the music later.
// The files come whole and are played from memory, because Safari asks for a file in parts and our host only sends whole ones.
import { programme } from '../music/programme.js';
const SOON = 8, AGAIN = 60, IN = .9, OUT = .8, AWAY = 3, KEEP = 3, LOW = .3;                     // seconds; IN and OUT: how fast it swells and fades
const HUSH = 'data:audio/wav;base64,UklGRkYDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSIDAACA' + 'gICA'.repeat(267);          // a tenth of a second of nothing
export class Music {
  piece = null; #place; #due = 0; #gone = 0; #A = null; #el = null; #vol = null; #files = new Map(); #spots = new Map(); #low = 0;       // piece: what plays now. due: when the next may begin. gone: when the one that is fading will be silent. spots: where each was left
  get heard() { return !!this.piece && !this.#gone; }
  began = () => {};                                                      // is told what begins
  plug(A) {
    this.#A = A; const el = this.#el = new Audio(HUSH); this.#vol = A.createGain(); this.#vol.gain.value = 0; A.createMediaElementSource(el).connect(this.#vol); this.#vol.connect(A.destination);
    for (const e of ['ended', 'error']) el.addEventListener(e, () => { if (!this.piece) return; if (!this.#gone) this.#due = A.currentTime + AGAIN; this.#spots.delete(this.piece); this.#end(); });
  }
  // Inside the tap that turns the sound on, and whenever it may have been stopped from outside. now: don't let anybody wait for it, wherever they are by now.
  wake(now) { if (now) { this.#due = 0; this.#place = undefined; } if (this.#el.paused && (now || this.piece)) this.#el.play().catch(() => {}); }
  rest() { this.#el.pause(); }
  // Something soft is to be heard over it, for so many seconds.
  low(s) { const t = this.#A.currentTime; this.#low = Math.max(this.#low, t + s); if (this.heard) this.#vol.gain.setTargetAtTime(LOW, t, .08); }
  // Every now and then: where the visitor is, and whether there is to be sound at all.
  play(place, on) {
    if (!this.#A || !on) { this.#vol?.gain.setTargetAtTime(0, this.#A.currentTime, .2); return; }
    const t = this.#A.currentTime, mine = programme[place] ? place : null; if (place !== this.#place) { if (this.#place) this.#due = t + SOON; this.#place = place; }
    if (this.piece && this.piece !== mine) { this.#gone ||= t + AWAY; if (t >= this.#gone) this.#leave(); } else this.#gone = 0;
    if (!this.piece && mine) { const url = this.#bring(mine); if (url && t >= this.#due) this.#begin(mine, url); }
    this.#vol.gain.setTargetAtTime(this.heard ? t < this.#low ? LOW : 1 : 0, t, this.#gone ? OUT : IN);
  }
  // Its address in memory, or null while it is on its way. The last few stay, for whoever goes in and out.
  #bring(n) {
    const f = this.#files; if (f.has(n)) return f.get(n); f.set(n, null);
    fetch(`music/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(`${r.status} for music/${n}.mp3`); return r.blob(); }).then((b) => {
      f.set(n, URL.createObjectURL(b)); const old = [...f.keys()].filter((k) => f.get(k) && k !== n && k !== this.piece); while (old.length >= KEEP) { const k = old.shift(); URL.revokeObjectURL(f.get(k)); f.delete(k); }
    }).catch((e) => { console.warn('no music:', e); setTimeout(() => f.delete(n), 20000); });                                 // and then it is asked for again
    return null;
  }
  #begin(n, url) { const el = this.#el, p = programme[n], at = this.#spots.get(n); this.piece = n; el.src = url; if (at) el.currentTime = at; el.play().catch(() => {}); if (window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: p.title, artist: `${p.who}. ${p.by}`, album: 'Vanishing Day' }); this.began(p); }
  // Whoever comes back hears it go on from a little before where it was; what was as good as over begins anew.
  #leave() { const { currentTime: t, duration: d } = this.#el; if (d - t > 20) this.#spots.set(this.piece, Math.max(0, t - 4)); else this.#spots.delete(this.piece); this.#end(); }
  #end() { this.piece = null; this.#gone = 0; this.#el.pause(); this.#el.src = HUSH; }
}
