// The rules of the puzzles, without anything to look at: numbers go in, what happened comes out. tests/after plays them in node.
const TAU = 2 * Math.PI, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Monet's stacks, opened like a safe. code: [[way, season], ...]; way 1 with the year, -1 against it. A number counts where the visitor turns back; the last one where they stand still. Standing about anywhere else does no harm.
export class Dial {
  constructor(code) { this.code = code; this.n = 0; this.last = null; this.way = 0; this.gone = 0; this.back = 0; this.still = 0; this.at = null; }
  // a: the visitor's angle round the stacks, growing with the year. season: what it is where they stand. Gives back 'click', 'slip', 'no' (a wrong one, with nothing to lose), 'open' or nothing.
  step(a, season, dt, near = true) {
    if (this.last === null || !near) { this.last = near ? a : null; this.way = this.gone = this.back = this.still = 0; return null; }
    const d = turned(a - this.last); this.last = a; let stop = null; this.still = Math.abs(d) > .02 * dt ? 0 : this.still + dt;
    if (!this.way) { this.gone += d; if (Math.abs(this.gone) > .12) { this.way = Math.sign(this.gone); this.gone = Math.abs(this.gone); this.at = season; } return null; }
    const f = d * this.way; if (f > 0 && f >= this.back) { this.gone += f - this.back; this.back = 0; this.at = season; } else this.back = Math.max(0, this.back - f);
    if (this.back > .15) { stop = [this.way, this.at, this.gone]; this.way = -this.way; this.gone = this.back; this.back = 0; } else if (this.still > 1.3 && this.n === this.code.length - 1 && this.is(this.way, season)) stop = [this.way, season, this.gone];
    if (!stop || stop[2] < .5) return null; return this.enter(stop[0], stop[1]);
  }
  is(way, season, n = this.n) { const [w, s] = this.code[n]; return w === way && s === season; }
  enter(way, season) {
    if (this.n >= this.code.length) return null; if (this.is(way, season)) { this.n++; return this.n === this.code.length ? 'open' : 'click'; }
    const had = this.n; this.n = this.is(way, season, 0) ? 1 : 0; return this.n ? 'click' : had ? 'slip' : 'no';
  }
}

// Round the church. a: the angle, growing against the clock. Rounds the right way count, the other way they are undone.
export class Rounds {
  constructor(want) { this.want = want; this.sum = 0; this.n = 0; this.last = null; }
  step(a, near = true) {
    if (!near) { this.last = null; return null; } if (this.last !== null && this.n < this.want) this.sum = Math.max(0, this.sum + turned(a - this.last)); this.last = a;
    const n = Math.min(this.want, Math.floor(this.sum / TAU + 1e-6)); if (n === this.n) return null; const up = n > this.n; if (!up && this.sum > this.n * TAU - .3) return null; this.n = n; return !up ? 'back' : n === this.want ? 'open' : 'round';
  }
}

// Klimt's wood: a stretch at a time, with something strange on it or not. On when there is nothing, back when there is.
export class Wood {
  constructor(rnd, kinds, { want = 5, far = 30, there = 15 } = {}) { Object.assign(this, { rnd, kinds, want, far, there, n: 0, run: 0, was: null }); this.start(); }
  start() { this.x = this.z = this.most = 0; this.way = null; this.odd = null; }
  // dx, dz: the step taken. Back is five metres at least, also for those who turn round at the first glance. Gives back 'gold', 'open', 'out' (it was wrong) or nothing. odd: { kind, x, z }, measured from where this stretch began.
  step(dx, dz) {
    if (this.n >= this.want) return null; this.x += dx; this.z += dz; const d = Math.hypot(this.x, this.z);
    if (!this.way) { if (d > 2) { this.way = [this.x / d, this.z / d]; const strange = this.run >= 2 ? !this.was : this.rnd() < .55; this.run = strange === this.was ? this.run + 1 : 1; this.was = strange; if (strange) { const [a, b] = this.way, side = (this.rnd() < .5 ? -1 : 1) * (1.2 + 1.6 * this.rnd()), left = this.kinds.filter((k) => k !== this.kind); this.kind = left[this.rnd() * left.length | 0]; this.odd = { kind: this.kind, x: a * this.there + b * side, z: b * this.there - a * side }; } } return null; }
    const along = this.x * this.way[0] + this.z * this.way[1]; this.most = Math.max(this.most, along);
    const on = d >= this.far, back = along < Math.min(1.5, this.most - 5); if (!on && !back) return null; const right = on !== !!this.odd; this.start(); if (!right) { const had = this.n; this.n = 0; return had ? 'out' : 'wrong'; } this.n++; return this.n === this.want ? 'open' : 'gold';
  }
}

// Seven stars on the ice, in the order in which they come out.
export class Stars {
  constructor(at, reach = 1.1) { this.at = at; this.reach = reach; this.n = 0; this.on = -1; }
  step(x, z) {
    let on = -1; this.at.forEach(([a, b], i) => { if (Math.hypot(x - a, z - b) < this.reach) on = i; }); if (on === this.on) return null; this.on = on; if (on < 0 || this.n >= this.at.length || on < this.n && on === this.n - 1) return null;
    if (on === this.n) { this.n++; return this.n === this.at.length ? 'open' : 'lit'; } const had = this.n; this.n = on === 0 ? 1 : 0; return had ? 'out' : null;
  }
}

// Nobody moves: how long somebody has kept their feet still.
export class Still { constructor() { this.t = 0; this.x = this.z = null; } step(x, z, dt) { const moved = this.x !== null && Math.hypot(x - this.x, z - this.z) > .25 * dt + 1e-6; this.x = x; this.z = z; this.t = moved ? 0 : this.t + dt; return moved; } }

// What is laid on the blank canvas. Full, and in another order: it all slides off.
export const laid = (on, order) => on.length < order.length ? 'more' : on.every((k, i) => k === order[i]) ? 'right' : 'wrong';

// The moon's road: how far beside the line towards the moon somebody is who set out at from.
export const beside = (from, az, x, z) => (x - from[0]) * Math.cos(az) - (z - from[1]) * Math.sin(az), along = (from, az, x, z) => (x - from[0]) * Math.sin(az) + (z - from[1]) * Math.cos(az);
export { turned, clamp };
