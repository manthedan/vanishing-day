"""Vincent van Gogh, Daubigny's Garden (Auvers, July 1890; Rudolf Staechelin collection): from the scan to a garden you can walk in. Run: python build.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from labels import *
import plan
p = finish(painting()); W, H = p.W, p.H
m = cat_mask(p); p.lift(m); keep = p.cls.copy(); p.cls[cv2.dilate(m, np.ones((9, 9), np.uint8)) > 0] = LAWN; near = np.zeros_like(m); near[755:845, 440:500] = 1; p.heal(m, patch=20, reach=150); p.show_labels()

# ---------- how far away everything is ----------
st = p.find_strokes(size=.86); x, y, k = st[:, 0], st[:, 1], st[:, 5].astype(int)
def ball(x, y, c, r):
    """Front surface of an egg-shaped thing, or its rim where the line of sight just misses it."""
    dx, dy = p.ray(x, y); r = np.asarray(r, float); d = np.stack([dx, dy, np.ones_like(dx)], -1)/r; o = (np.array([0, p.eye, 0])-c)/r; A = (d*d).sum(-1); B = (d*o).sum(-1); C = (o*o).sum()-1; return (-B-np.sqrt(np.maximum(B*B-A*C, 0)))/A
def plane(x, y, a, b):
    """Upright wall through the ground points a and b."""
    dx, _ = p.ray(x, y); (ax, az), (bx, bz) = a, b; n = np.array([bz-az, ax-bx]); return (n[0]*ax+n[1]*az)/(n[0]*dx+n[1]+1e-9)
edge_z = lambda x: np.interp(x, *zip(*plan.EDGE))                              # where the flower border meets the lawn, by picture column
def depth(x, y, k):
    x, y, k = np.asarray(x, float), np.asarray(y, float), np.asarray(k, int); dx, dy = p.ray(x, y); g = np.asarray(p.ground_z(x, y, far=43.2)); z = g.copy(); s = lambda *v: np.isin(k, v); up = lambda q: p.eye+dy*q
    def put(kinds, d): m = s(*kinds); z[m] = np.broadcast_to(d, x.shape)[m]
    put([SKY], 200); put([VILLA], 62); put([WALL], plan.HOUSE_Z); put([STACK], 46.); put([ROUND], ball(x, y, *plan.ROUND)); put([KNOLL], ball(x, y, *plan.KNOLL))
    put([ROOF], (5.6-p.eye-plan.HOUSE_Z*.54)/(dy-.54)); put([CHURCH], np.interp(x, [1240, 1300, 1400, 1520], [92, 92, 112, 116]))
    put([LIME], np.min([ball(x, y, c, r) for c, r in plan.LIMES[:4]], 0)); put([TRUNKS], 39.5); put([DARK], ball(x, y, *plan.YEW)); put([CURL], np.minimum(ball(x, y, *plan.CURL), 21.)); put([BACK], np.minimum(g, 21.5)); put([BENCH], 18.7); put([TABLE], np.clip(g, 17., 18.4)); put([SEATED], 22.4); put([LADY], 23.7)
    put([BUSH], np.minimum(np.min([ball(x, y, c, r) for c, r in plan.BUSH], 0), g)); put([WOODS], np.min([ball(x, y, c, r) for c, r in plan.WOODS], 0))
    zb = edge_z(x); hedge = zb+.75; hedge = hedge+.3*np.maximum(up(hedge), 0); put([HEDGE], np.minimum(hedge, 43)); put([BORDER], np.minimum(g, zb+.25+.35*np.clip(up(zb+.3), 0, 1.2)))
    put([TREEA], np.where((y > 392) | (np.abs(x-934) < 5), 14.3, ball(x, y, *plan.TREEA))); put([TREEB], np.where((y > 420) | ((np.abs(x-1206) < 6) & (y > 350)), 10.04, ball(x, y, *plan.TREEB))); put([ROSES], np.minimum(ball(x, y, *plan.ROSES), g))
    gate = plane(x, y, *plan.GATE); put([GATE], gate); put([WHITEWALL], np.maximum(plane(x, y, *plan.GATE), 6.5)); put([LANE], np.minimum(gate+2.6, 14)); put([FLAME], np.minimum(np.maximum(6.45, plane(x, y, *plan.GATE)-.35), g))
    put([PLANTS], np.minimum(p.march(x, y, plan.bed_height, near=3.8, far=14, step=1.004), 11.2)); put([SNOW], np.minimum(ball(x, y, *plan.SNOW), g)); return z
z = depth(x, y, k); p.canvas(z)

# ---------- what stands behind the things in front ----------
def carried(mask, table):                                      # what is behind: {kind: polygon or None = everywhere}
    q = np.where(mask, 0, p.cls)
    for v, poly in table:
        c = np.zeros_like(p.cls)
        if poly is None: c[:] = 1
        else: cv2.fillPoly(c, [np.array(poly, np.int32)], 1)
        q[(q == 0) & (c > 0)] = v
    return q
G = {LAWN: ["lawn", "lawn_light", "lawn_green"], FARLAWN: ["lawn_green", "lawn"], WALL: ["pink"], ROOF: ["roof"], HEDGE: ["hedge", "hedge_dark"], BACK: ["brown", "bush_dark"], SKY: ["sky"], DARK: ["yew"], WOODS: ["hedge", "hedge_dark"], LANE: ["lawn", "lawn_light"], CHURCH: ["church"], SOIL: ["soil"]}
at = lambda *v: np.isin(p.cls, v)
p.behind(at(LIME, TRUNKS, KNOLL), depth, carried(at(LIME, TRUNKS, KNOLL), [(ROOF, [(0, 150), (1600, 150), (1600, 204), (0, 204)]), (WALL, [(0, 200), (1600, 200), (1600, 366), (0, 366)]), (FARLAWN, None)]), G)
p.behind(at(LADY, SEATED, TABLE, BENCH), lambda x, y, k: np.maximum(depth(x, y, k), 24.3), carried(at(LADY, SEATED, TABLE, BENCH), [(WALL, [(540, 300), (680, 300), (680, 362), (540, 362)]), (FARLAWN, [(540, 355), (680, 355), (680, 430), (540, 430)]), (BACK, None)]), G)
p.behind(at(TREEA, TREEB), depth, carried(at(TREEA, TREEB), [(WALL, [(840, 200), (1000, 200), (1000, 262), (840, 262)]), (HEDGE, None)]), G)

# ---------- the study: the same garden a month earlier, from almost the same spot ----------
import study; q = study.build(p)

# ---------- strokes to reuse ----------
c = p.candidates(n=110000, max_wid=30, max_len=60, min_len=13, aspect=(1.05, 2.4), coherence=.06, thr=13); kd, L, a, b = c["kind"], c["L"], c["a"], c["b"]; on = lambda *v: np.isin(kd, v) & (c["wid"] > 6)
p.library({"orange": (on(BORDER, CHURCH, ROSES) & (a > 14) & (L > 46), 10), "iris": (on(BORDER, FLAME) & (b < -3) & (L > 44), 8), "blossom": (on(PLANTS, SNOW) & (L > 77) & (b < 34) & (a > -9), 14)}, cell=(128, 96), cols=8, apart=12); flowers = (p.atlas_img, p.atlas)
c = p.candidates(n=120000, max_wid=20, min_len=30); kd, L, a, b, ang = c["kind"], c["L"], c["a"], c["b"], c["ang"]; on = lambda *v: np.isin(kd, v); lawn = on(LAWN, FARLAWN)
p.library({
    "lawn": (lawn & (L > 60) & (L < 76) & (b > 40) & (a > -24), 28), "lawn_light": (lawn & (L > 75), 20), "lawn_green": (lawn & (L < 62) & (a < -18), 24), "lawn_red": (lawn & (a > -2) & (b > 22) & (L > 45), 10), "lawn_dark": (lawn & (L < 42), 12),
    "bush": (on(BUSH) & (L > 44) & (L < 66) & (a < -8), 20), "bush_light": (on(BUSH, CURL) & (L > 62), 12), "bush_dark": (on(BUSH, CURL, BACK) & (L < 36), 14), "yew": (on(DARK) & (L < 34), 12),
    "lime": (on(LIME, TREEA, TREEB) & (L > 50), 22), "lime_dark": (on(LIME, TREEA, TREEB) & (L < 48), 10), "hedge": (on(HEDGE, WOODS, ROUND) & (L > 34), 20), "hedge_dark": (on(HEDGE, WOODS, ROUND) & (L < 30), 14),
    "pink": (on(WALL, VILLA) & (L > 62) & (a > 0), 16), "roof": (on(ROOF) & (b < -8), 14), "church": (on(CHURCH) & (L < 52), 14), "brown": (on(BACK, TABLE, BENCH) & (L > 34) & (L < 62), 12),
    "soil": (on(SOIL) & (b < 14), 16), "blue": (on(GATE, FLAME, SOIL, SNOW, LADY) & (b < 2) & (L < 52), 10), "cream": (on(WHITEWALL, SNOW, PLANTS) & (L > 78) & (b < 34), 18), "plant": (on(PLANTS) & (L > 48) & (a < -4), 20), "plant_dark": (on(PLANTS, FLAME, ROSES) & (L < 42), 12),
    "sky": (on(SKY) & (L > 48) & (L < 76), 28), "sky_light": (on(SKY) & (L > 74), 20)}, cell=(384, 72), cols=10)
q["libs"].insert(0, flowers); study.merge(p, q)

# ---------- sky and ground ----------
def heaven(az, el):                                            # his sky: level dashes of cream and pale blue over teal, greener as it rises
    e = np.degrees(el); f = p.sky_field; r = cv2.GaussianBlur(np.random.default_rng(5).random(e.shape), (3, 1), 0); r = (np.argsort(np.argsort(r.ravel()))/r.size).reshape(e.shape); C = lambda *v: np.array(v[::-1], float)
    base = C(132, 172, 160)+(C(104, 154, 160)-C(132, 172, 160))*np.clip(e/60, 0, 1)[..., None]+f[..., None]*C(9, 7, 3); cream = np.clip(.40-.18*np.clip(e/50, 0, 1)+.13*f, .06, .7); blue = cream+.26+.08*np.sin(az*3+e*.05); green = blue+.14
    pick = np.where((r < cream)[..., None], C(214, 214, 172), np.where((r < blue)[..., None], C(126, 166, 188), np.where((r < green)[..., None], C(142, 170, 118), base))); return np.clip(base*.3+pick*.7, 0, 255)
p.sky(tone=((-6, .86), (6, .8), (14, .62), (28, .4), (50, .28), (90, .2)), wobble=((-6, .1), (12, .22), (40, .26), (90, .22)), scale=.8, angle=lambda az, el: .10*np.sin(az*3+el*5)+.05*np.sin(az*11), colour=heaven, hold=15)
plan.ground(p)
p.export(quality=82, atlas_quality=82, scene=dict(study=q["scene"], plan=plan.scene()))
