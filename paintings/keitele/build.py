"""Lake Keitele: from the scan to web/worlds/keitele. Run with $PY paintings/keitele/build.py"""
from plan import *
import plan
p, X, Y = label(); p.show_labels(); at = lambda pts, x=np.arange(1600): np.interp(x, *zip(*pts)); K = p.cls
ISLAND = dict(x=23.5, z=152., rx=17.8, rz=14.4, n=3.2); WATER = p.eye*p.F                       # WATER/(y-HOR) = depth of the lake's surface on row y

# ---------- which way the brush went ----------
p._analyse(2, 9.); own = cv2.resize(p.th, (p.W, p.H), interpolation=cv2.INTER_NEAREST); ang = own.copy(); up = np.pi/2
upright = (K == STILL) & (Y > 300) & (Y < 592) & ~((X > 345) & (X < 520) & (Y > 505)) & ~((X < 215) & (Y > 500)); ang[(K == STILL)] = 0; ang[upright] = up; ang[(K == STILL) & (X > 1500) & (Y < 300)] = up; ang[(K == STILL) & (X > 930) & (Y > 625) & (Y < 690)] = up
for k, (a, b) in RIBBONS.items(): mid = (at(a)+at(b))/2; slope = np.arctan(cv2.GaussianBlur(np.gradient(mid).astype(np.float32).reshape(1, -1), (0, 0), 40))[0]; m = (K == BAND) & (Y >= at(a)) & (Y < at(b)); ang[m] = np.broadcast_to(slope, K.shape)[m]
q = (own+up) % np.pi-up; ang[K == FLECK] = np.clip(q, -.3, .3)[K == FLECK]; ang[(K == HILL) | (K == RIDGE)] = 0; ang[(K == ISLE)] = up; ang[(K == ISLE) & (Y > 202)] = 0
st = p.find_strokes(size=1.15, angle=ang, seed=2); x, y, kind = st[:, 0], st[:, 1], st[:, 5].astype(int)

# ---------- how far away ----------
z = p.ground_z(x, y, far=900); z[kind == SKY] = 790; z[kind == HILL] = 740; ridge = kind == RIDGE; z[ridge] = np.where(x[ridge] > 1300, 620, np.interp(y[ridge], [20, 100, 150], [600, 530, 482]))
def isle_front(px):                                                    # depth of the island's near shore in the column px
    zz = np.linspace(135, 153, 60)[None]; xx = (np.atleast_1d(px)[:, None]-800)/p.F*zz; ins = np.abs((xx-ISLAND["x"])/ISLAND["rx"])**ISLAND["n"]+np.abs((zz-ISLAND["z"])/ISLAND["rz"])**ISLAND["n"] < 1; return np.where(ins.any(1), zz[0][np.argmax(ins, 1)], 150)
i = kind == ISLE; z[i] = isle_front(x[i])+np.interp(y[i], [85, 130, 200, 216], [9, 4, 2.2, .2]); p.canvas(z)

# ---------- the stroke library ----------
p._analyse(2, 9.); A2 = cv2.resize(ang.astype(np.float32), (3200, p.H*2), interpolation=cv2.INTER_NEAREST); C2 = p.C; wet = (C2 >= STILL) | (C2 == ISLE); p.th = np.where(wet | (C2 == HILL) | (C2 == RIDGE), A2, p.th).astype(np.float32); p.co = np.where(C2 == SKY, p.co, np.maximum(p.co, .8)).astype(np.float32)
lab = lab_of(cv2.resize(p.big, (3200, p.H*2), interpolation=cv2.INTER_AREA)); V, Hh = cv2.blur(cv2.GaussianBlur(lab, (0, 0), 2.), (1, 25)), cv2.blur(cv2.GaussianBlur(lab, (0, 0), 1.6), (25, 1)); vert = np.abs(np.sin(A2)) > .7; p.sm = np.where((C2 == SKY)[..., None], p.sm, np.where(vert[..., None], V, Hh)).astype(np.float32)     # look past the weave of the canvas
c = p.candidates(n=140000, max_wid=26, min_len=40, thr=8.5, seed=4); k, L, a, b = c["kind"], c["L"], c["a"], c["b"]; chroma = np.hypot(a, b); water = k == STILL; tall = c["ang"] > 60; vs = water & tall & (c["ang"] < 120)
print({n: int((k == n).sum()) for n in np.unique(k)}, "vertical", int(vs.sum()))
p.library({
  "still_light": (vs & (L > 78), 44), "still_mid": (vs & (L > 58) & (L <= 78) & (b > -14), 48), "still_blue": (water & (b < -14) & (L > 50), 30), "still_dark": (vs & (L <= 58), 50),
  "band": ((k == BAND) & (L > 60) & (L < 78) & (c["y"] > 440), 72), "glint": (((k == FLECK) | (water & ~tall)) & (L > 74) & (c["wid"] < 9), 44), "fleck": ((k == FLECK) & (L > 52) & (L <= 74) & (c["wid"] < 10), 62),
  "sky_cloud": ((k == SKY) & (L > 80), 44), "sky_blue": ((k == SKY) & (L < 74) & (b < -12), 38), "hill": (((k == HILL) | (k == RIDGE)), 26),
  "needle": ((k == ISLE) & (L < 30) & (c["y"] < 200), 26), "leaf": ((k == ISLE) & (L > 32) & (a < 2) & (c["y"] < 190), 16), "rust": (((k == ISLE) & (a > 5) & (L > 22)), 12)}, cell=(512, 72))

# ---------- the sky ----------
import sky; c, th = sky.build(p); p.sky(colour=lambda az, el: c, angle=lambda az, el: th, hold=5.)
p.export(quality=74, atlas_quality=66)
