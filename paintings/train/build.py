"""J. M. W. Turner, Rain, Steam and Speed (1844): from scan to the pieces of web/worlds/train.  build.py [labels]  stops after the labels.

World: x right, y up, z into the picture, metres. E = (0, 2.4, 0). The railway runs to the vanishing point (840, 645), so a line along it has X = x - TX z.
Heights: water -11.6, meadow about -10.4, rails -2.2, parapet tops -.5, the landing at the frame 0. All read off the picture: the engine's chimney (4.6 m) just touches the horizon.
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
from scipy.ndimage import zoom
CR = .002; q = lambda pts: [((x-1600*CR)/(1-2*CR), (y-1195*CR)/(1-2*CR)) for x, y in pts]        # labels were read off the uncropped scan
p = Painting("train", "train.jpg", crop=(CR, CR, 1-CR, 1-CR), hor=645, hw=2.1, eye=2.4)
F, TX, WATER_Y, MEADOW, RAIL, PAR = p.F, 40/p.F, -11.6, -10.4, -2.2, -.5
SKY, HILL, ROAD, WATER, BANK, FACE, COPE, TRACK, WALL, FIELD, TREES, TRAIN, FAR = 1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17

# ---------- labels ----------
P = lambda k, *polys: p.poly(k, *[q(a) for a in polys])
P(HILL, [(-9,588),(60,592),(110,572),(160,552),(250,538),(350,538),(440,542),(500,556),(580,572),(680,582),(780,588),(860,592),(870,700),(500,720),(300,720),(-9,720)])
P(FAR, [(860,592),(1000,588),(1200,585),(1400,580),(1609,566),(1609,665),(840,665)])
P(FIELD, [(850,652),(1100,652),(1300,654),(1609,658),(1609,930),(1100,745),(850,656)])
P(WATER, [(-9,740),(260,740),(260,800),(300,825),(340,850),(400,880),(450,905),(520,915),(600,930),(700,942),(808,935),(850,935),(1010,985),(1010,1204),(-9,1204)])
P(BANK, [(262,742),(300,712),(420,700),(520,694),(620,690),(620,935),(520,915),(450,905),(400,880),(340,850),(300,825),(250,800),(205,780),(230,760)])
P(TREES, [(560,700),(620,690),(700,674),(800,656),(862,650),(885,690),(864,740),(852,800),(850,935),(808,937),(700,943),(600,931),(560,922)])
P(ROAD, [(-9,703),(300,707),(334,722),(306,744),(262,750),(246,732),(220,730),(204,748),(203,800),(196,868),(176,868),(176,790),(170,752),(150,735),(128,733),(104,746),(94,770),(92,882),(58,882),(56,790),(40,752),(14,744),(-9,744)])
P(TRACK, [(842,648),(1000,700),(1609,1075),(1609,1204),(1318,1204),(1240,1098),(1200,1060),(1150,1014),(1100,958),(1050,894),(1000,842),(950,792),(905,738),(868,690)])
P(WALL, [(842,646),(1000,703),(1100,739),(1200,776),(1300,811),(1400,849),(1500,886),(1609,924),(1609,1088),(1500,1025),(1400,968),(1300,909),(1200,852),(1100,794),(1000,737),(900,680)])
P(FACE, [(880,690),(866,740),(853,800),(851,926),(812,953),(805,962),(806,1204),(1318,1204),(1240,1098),(1200,1060),(1150,1014),(1100,958),(1050,894),(1000,842),(950,792),(905,738)])
P(COPE, [(860,668),(905,738),(950,792),(1000,842),(1050,894),(1100,958),(1150,1014),(1200,1060),(1240,1098),(1318,1204),(1106,1204),(1060,1070),(1010,960),(970,890),(930,810),(895,745)])
P(WATER, [(896,1204),(898,1070),(903,1020),(914,1002),(935,990),(955,990),(972,1004),(986,1042),(996,1100),(1004,1204)])
train_poly = q([(897,650),(925,652),(962,660),(1010,686),(1012,672),(1024,660),(1044,657),(1052,666),(1049,644),(1069,644),(1069,692),(1090,708),(1102,738),(1122,755),(1124,782),(1104,800),(1015,803),(984,792),(968,772),(940,727),(903,692)])
boat_poly = q([(206,960),(208,940),(217,932),(224,928),(231,927),(238,918),(248,916),(251,926),(248,946),(243,958),(231,967),(215,967)])
hare_poly = q([(1306,956),(1324,955),(1344,972),(1344,984),(1326,982),(1308,970)])
mask = lambda poly: cv2.fillPoly(np.zeros((p.H, p.W), np.uint8), [np.array(poly, np.int32)], 1)
m_train, m_boat, m_hare = mask(train_poly), mask(boat_poly), mask(hare_poly)
under = p.cls.copy(); p.cls[m_train > 0] = TRAIN; p.show_labels()
if "labels" in sys.argv: sys.exit()

# ---------- depth of everything ----------
def dig(x, y, h): return np.where(y > p.hor+.5, h*F/np.maximum(y-p.hor, .5), 1e4)            # a level h metres below the eye
def depth(x, y, kind):
    x, y = np.asarray(x, float), np.asarray(y, float); z = np.full(len(x), 200.); k = np.asarray(kind)
    m = k == HILL; z[m] = np.clip(dig(x, y, 13)[m], 170, 300); m = k == FAR; z[m] = np.clip(dig(x, y, 13)[m], 200, 320)
    m = k == FIELD; z[m] = np.clip(dig(x, y, 13)[m], 40, 240)
    m = k == WATER; z[m] = np.clip(dig(x, y, 14)[m], 20, 150); m = k == BANK; z[m] = np.clip(dig(x, y, 13)[m], 58, 200)
    m = k == ROAD; z[m] = 112
    m = k == TREES; base = np.interp(x, [560, 700, 800, 850], [66, 63, 64, 70]); z[m] = np.minimum(base+np.maximum(0, 740-y)*.22, dig(x, y, 13.4)*1.03)[m]
    m = k == TRACK; z[m] = np.clip(dig(x, y, 4.6)[m], 6, 220)
    wall = np.where(x > 842, 8.0*F/np.maximum(x-840, 1), 300); m = k == WALL; z[m] = np.clip(wall[m], 6, 220)
    m = k == COPE; z[m] = np.clip(dig(x, y, 2.9)[m], 5.6, 200)
    face = np.where(x > 842, 1.55*F/np.maximum(x-840, 1), 300); m = k == FACE; pier = np.interp(y, [800, 930, 960], [35, 33, 31.2])                                   # the bridge's side, and the pier that stands out from it
    z[m] = np.where((x < 905) & (y > 800), np.minimum(np.clip(face, 8, 80), pier), np.clip(face, 6.5, 80))[m]
    return z
# the train: its front is a disc across the track, its carriages run back along it
def train_depth(x, y): side = np.where(x > 842, 5.35*F/np.maximum(x-840, 1), 200); return np.where(x > 1010, np.where((x < 1038) & (y < 700), 41.5, 37.), np.clip(side, 38, 105))

# ---------- the train, the boat and the hare come off the canvas: they are going to move ----------
whole = p.big.copy(); flat = p.full.copy()
st_all = p.find_strokes(size=.75, layers=((30, 200, 56, 60, 24), (17, 150, 30, 36, 13), (12, 90, 17, 26, 9)), seed=3); tr = st_all[st_all[:, 5] == TRAIN]; zt = train_depth(tr[:, 0], tr[:, 1])
x0, y0, x1, y1 = [int(v) for v in (min(a for a, _ in train_poly)-14, min(b for _, b in train_poly)-14, max(a for a, _ in train_poly)+14, max(b for _, b in train_poly)+14)]; K = p.K
cv2.imwrite(f"{p.web}/engine.webp", whole[int(y0*K):int(y1*K), int(x0*K):int(x1*K)], [cv2.IMWRITE_WEBP_QUALITY, 90])
json.dump(dict(box=[x0, y0, x1, y1], rows=[[round(float(v), 2) for v in (r[0], r[1], r[2] % np.pi, r[3], r[4], z)]+[int(r[6])] for r, z in zip(tr, zt)]), open(f"{p.web}/engine.json", "w"), separators=(",", ":")); print("train strokes", len(tr))
p.cls[:] = under; p.lift(m_boat); p.heal(np.maximum(m_train, m_hare), patch=22, reach=200); p.heal(cv2.dilate(m_boat, np.ones((9, 9), np.uint8)), patch=40, reach=150)
# close to the vanishing point everything is a few pixels wide: there the hole is closed by running the colours together, with the grain of the paint on top
m = m_train.copy(); m[:, 978:] = 0; m[712:] = 0; m = cv2.dilate(m, np.ones((13, 13), np.uint8)); soft = cv2.inpaint(cv2.GaussianBlur(p.small, (0, 0), 1.5), m, 9, cv2.INPAINT_TELEA); H0, W0 = p.big.shape[:2]
big = cv2.resize(cv2.GaussianBlur(soft, (0, 0), 3), (W0, H0), interpolation=cv2.INTER_CUBIC).astype(np.float32); gy0, gx0 = int(400*K), int(900*K); grain = p.big[gy0:gy0+int(110*K), gx0:gx0+int(160*K)].astype(np.float32); grain -= cv2.GaussianBlur(grain, (0, 0), 9); gh, gw = grain.shape[:2]; ty, tx = int(626*K), int(880*K); big[ty:ty+gh, tx:tx+gw] += grain*.8
a = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (W0, H0)), (0, 0), 7)[..., None]; p.big = np.clip(p.big*(1-a)+big*a, 0, 255).astype(np.uint8); p.refresh(); p.save("healed.png", p.small)

# ---------- canvas strokes ----------
st = p.find_strokes(size=1.2); x, y, kind = st[:, 0], st[:, 1], st[:, 5].astype(int); p.canvas(depth(x, y, kind))
hid = p.cls.copy()
def back(x, y, k): return depth(x, y, k)

# ---------- the stroke library: soft, dry, broad. Turner's paint has few edges, so each piece gets its own edge: bristles running dry ----------
CW, CH, COLS = 384, 112, 8; rng = np.random.default_rng(4)
lab = lab_of(cv2.GaussianBlur(p.small, (0, 0), 2)); ga = cv2.cvtColor(p.small, cv2.COLOR_BGR2GRAY).astype(np.float32); gx, gy = cv2.Scharr(ga, cv2.CV_32F, 1, 0), cv2.Scharr(ga, cv2.CV_32F, 0, 1)
A, D, O = [cv2.GaussianBlur(v, (0, 0), 6) for v in (gx*gx, gy*gy, gx*gy)]; th = .5*np.arctan2(2*O, A-D)+np.pi/2; co = np.sqrt((A-D)**2+4*O*O)/(A+D+1e-6)
fk = p.full.shape[1]/1600
def noise(h, w, sy, sx, r): n = cv2.GaussianBlur(r.normal(size=(h, w)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy); return n/(n.std()+1e-6)
def patch_at(img, cx, cy, a, L, W, w, h):
    M = np.array([[np.cos(a)*L/w, -np.sin(a)*W/h, 0], [np.sin(a)*L/w, np.cos(a)*W/h, 0]], np.float32)*fk; M[:, 2] = np.array([cx*fk, cy*fk])-M[:, :2]@np.array([w/2, h/2]); return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
def dry(pc, i, wet=.0):
    """How much paint lies where: full along the middle, breaking up into bristle marks at the sides and the far end, and riding on the ridges of the paint below."""
    h, w = pc.shape[:2]; r = np.random.default_rng(1000+i); v, u = np.mgrid[0:h, 0:w]; u, v = (u+.5)/w*2-1, (v+.5)/h*2-1; g = cv2.cvtColor(pc, cv2.COLOR_BGR2GRAY).astype(np.float32); rel = g-cv2.GaussianBlur(g, (0, 0), 7); rel /= rel.std()+1e-6
    br = noise(h, w, 1.5, 46, r)*.6+noise(h, w, 4.5, 80, r)*.7+noise(h, w, 1.6, 1.6, r)*.16; bow = .12*np.sin(u*1.6+r.uniform(0, 6)); s = 1-np.abs(v+bow)*1.04; e = np.minimum(np.clip((u+1)/.20, 0, 1), np.clip((1-u)/(.34+.3*r.random()), 0, 1))
    E = np.minimum(np.clip(s/.62, 0, 1), e); a = smooth(.06, .62, E*1.18+.17*br*(1.15-E)+.05*np.clip(rel, -2, 2)-.12+wet); a *= np.clip(np.minimum((1-np.abs(u))/.03, (1-np.abs(v))/.06), 0, 1); return a
def library(groups):
    total = sum(g[1] for g in groups.values()); rows = -(-total//COLS); at = np.zeros((rows*CH, COLS*CW, 4), np.uint8); info, ranges, n = [], {}, 0; print("library", total, at.shape)
    for name, (m, want, L, W, kw) in groups.items():
        ys, xs = np.where(cv2.erode(m.astype(np.uint8), np.ones((5, 5), np.uint8))); pick = rng.choice(len(ys), min(len(ys), 2600), replace=False); got, first = [], n; sc = []
        for j in pick:
            cx, cy = xs[j], ys[j]
            if not (12 < cx < p.W-12 and 12 < cy < p.H-12): continue
            a = float(th[cy, cx]) if kw.get("angle") is None else kw["angle"]+rng.normal(0, .12); ln, wd = L*rng.uniform(.75, 1.25), W*rng.uniform(.8, 1.25); t = np.linspace(-.42, .42, 7); px, py = np.clip(cx+np.cos(a)*t*ln, 0, p.W-1).astype(int), np.clip(cy+np.sin(a)*t*ln, 0, p.H-1).astype(int)
            if m[py, px].mean() < .85: continue
            c = lab[py, px]; sc.append((co[cy, cx]*kw.get("coh", 1.)-c.std(0).sum()/kw.get("calm", 14.)+rng.random()*.35, cx, cy, a, ln, wd, c[:, 0].mean()))
        if not sc: raise SystemExit('nothing for '+name)
        sc.sort(reverse=True); Ls = np.array([s[6] for s in sc]); lo, hi = np.percentile(Ls, [3, 97]); quota = np.zeros(6, int)
        for relax in (0, 1):
            for s in sc:
                if len(got) >= want: break
                b = int(np.clip((s[6]-lo)/(hi-lo+1e-6)*6, 0, 5))
                if (quota[b] >= -(-want//5) and not relax) or any(np.hypot(s[1]-o[1], s[2]-o[2]) < (18 if not relax else 9) for o in got): continue
                quota[b] += 1; got.append(s)
        for s in got:
            _, cx, cy, a, ln, wd, _ = s; w = CW-4; h = int(np.clip(w*wd/ln, 36, CH-4)); pc = patch_at(p.full, cx, cy, a, ln, wd, w, h); al = dry(pc, n, kw.get("wet", 0.)); r, c = divmod(n, COLS); X, Y = c*CW, r*CH
            low = cv2.GaussianBlur(pc.astype(np.float32), (0, 0), 26); mean = (pc.astype(np.float32)*al[..., None]).sum((0, 1))/al.sum(); pc = np.clip(pc.astype(np.float32)+(mean-low)*kw.get("even", .45), 0, 255).astype(np.uint8)       # one stroke, one colour, but not quite
            at[Y:Y+CH, X:X+CW, :3] = cv2.copyMakeBorder(pc, 0, CH-h, 0, CW-w, cv2.BORDER_REPLICATE); at[Y:Y+h, X:X+w, 3] = enc(al); info.append([X, Y, w, h, *[round(float(v), 1) for v in mean[::-1]], round(ln, 1), round(wd, 1)]); n += 1
        ranges[name] = [first, n-first]; print(f"  {name}: {n-first} of {want}")
        if n == first: raise SystemExit("no strokes for "+name)
    p.atlas_img, p.atlas = at, dict(size=[COLS*CW, rows*CH], ranges=ranges, strokes=info); a = at[..., 3:]/255.; g = np.where((np.indices(at.shape[:2]).sum(0)//24 % 2)[..., None] > 0, 128, 104); p.save("library.png", cv2.resize((g*(1-a)+at[..., :3]*a).astype(np.uint8), None, fx=.45, fy=.45, interpolation=cv2.INTER_AREA))
C = p.cls; Lm, am, bm = [cv2.GaussianBlur(lab[..., i], (0, 0), 6) for i in range(3)]; yy, xx = np.mgrid[0:p.H, 0:p.W]; S = C == SKY; chroma = np.hypot(am, bm)
for k, nm in ((SKY, "sky"), (WATER, "water"), (TREES, "trees"), (BANK, "bank"), (FACE, "face"), (COPE, "cope"), (WALL, "wall"), (TRACK, "track"), (FIELD, "field"), (FAR, "far"), (HILL, "hill"), (ROAD, "road")):
    m = C == k; print(f"  {nm:6s}", *[f"{n} {np.percentile(v[m], [5, 25, 50, 75, 95]).round(0).astype(int)}" for n, v in (("L", Lm), ("a", am), ("b", bm))])
library({
    "sky_light": (S & (Lm > 74) & (yy > 40), 34, 170, 40, {}), "sky_gold": (S & (bm > 15) & (yy > 40), 28, 170, 40, {}), "sky_grey": (S & (Lm < 71) & (bm < 14), 30, 180, 42, {}), "sky_blue": (S & (bm < 3), 28, 170, 40, {}),
    "water_light": ((C == WATER) & (Lm > 62) & (xx < 800), 24, 150, 26, dict(angle=.05)), "water_gold": ((C == WATER) & (bm > 26) & (xx < 800), 22, 140, 26, dict(angle=.05)), "water_dark": ((C == WATER) & (Lm < 51) & (xx < 800), 20, 150, 26, dict(angle=.05)), "water_blue": ((C == WATER) & (bm < 17) & (xx < 640), 16, 150, 24, dict(angle=.05)),
    "tree_gold": ((C == TREES) & (bm > 23) & (Lm > 46), 26, 70, 20, dict(calm=22.)), "tree_dark": (((C == TREES) | (C == BANK)) & (Lm < 45), 24, 90, 24, {}), "bank": ((C == BANK), 20, 90, 22, {}), "hill": ((C == HILL), 24, 90, 24, dict(calm=20.)),
    "stone": ((C == ROAD), 12, 60, 15, {}), "face": ((C == FACE) & (Lm < 45), 24, 120, 28, {}), "cope": ((C == COPE) & (am > 10), 26, 120, 24, {}), "wall": ((C == WALL) & (xx > 1200), 24, 140, 30, {}),
    "track_light": ((C == TRACK) & (Lm > 48), 28, 130, 24, {}), "track_brown": ((C == TRACK) & (Lm < 43), 26, 130, 24, {}), "field": ((C == FIELD) & (bm > 17), 26, 90, 22, dict(calm=20.)), "field_rose": ((C == FIELD) & (yy > 720) & (xx > 1250) & (am > -.5), 18, 100, 24, {}), "far": ((C == FAR) & (bm < 9), 18, 110, 24, {}),
})
# ---------- veils: torn sheets of his sky, thin at the edges, to hang in the air. 0-11 sky, 12-19 steam, 20-23 rain ----------
def veils(cols=4, rows=6, w=512, h=256):
    from PIL import Image
    at, mean, r = np.zeros((rows*h, cols*w, 4), np.uint8), [], np.random.default_rng(12); ok = cv2.erode(S.astype(np.uint8), np.ones((9, 9), np.uint8)); used = []
    v, u = np.mgrid[0:h, 0:w]; u, v = (u+.5)/w*2-1, (v+.5)/h*2-1
    for n in range(cols*rows):
        kind = 0 if n < 12 else 1 if n < 20 else 2; L, W = ((330, 150), (200, 100), (230, 26))[kind]; best = None
        for _ in range(500):
            cx, cy = r.uniform(L*.5+12, p.W-L*.5-12), r.uniform(L*.32+16, 560); a = float(th[int(cy), int(cx)])
            if kind == 1: a = r.uniform(-.6, .6)
            t = np.linspace(-.48, .48, 9); px, py = [np.clip(q, 0, m-1).astype(int) for q, m in ((cx+np.outer(np.cos(a)*t*L, np.ones(5))+np.outer(np.ones(9), -np.sin(a)*np.linspace(-.45, .45, 5)*W), p.W), (cy+np.outer(np.sin(a)*t*L, np.ones(5))+np.outer(np.ones(9), np.cos(a)*np.linspace(-.45, .45, 5)*W), p.H))]
            if ok[py, px].mean() < .97: continue
            c = lab[py, px]; near = sum(max(0, 1-np.hypot(cx-o[0], cy-o[1])/150) for o in used if o[2] == kind); light = c[..., 0].mean(); want = (62+22*(n/11), 84, 78)[kind]; sc = co[int(cy), int(cx)]*(1.2 if kind == 2 else .5)-abs(light-want)/(10, 6, 9)[kind]-near*1.5+r.random()*.3
            if best is None or sc > best[0]: best = (sc, cx, cy, a)
        _, cx, cy, a = best; used.append((cx, cy, kind)); pc = patch_at(p.full, cx, cy, a, L, W, w, h).astype(np.float32); g = cv2.cvtColor(pc.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32); rel = g-cv2.GaussianBlur(g, (0, 0), 14); rel /= rel.std()+1e-6
        if kind == 0:                                              # a sweep of a wide dry brush: long bristle tears, holes, nothing where it ends
            f = noise(h, w, 26, 90, r)*.55+noise(h, w, 9, 60, r)*.45+noise(h, w, 2.2, 52, r)*.30+np.clip(rel, -2, 2)*.10; e = 1-np.sqrt((u*1.02)**2+(v*1.05)**2); al = smooth(.02, .95, e*1.5+f*.30*np.clip(e*3, 0, 1)-.12)*.92
        elif kind == 1:                                            # steam: scumbled round and round
            f = noise(h, w, 24, 34, r)*.6+noise(h, w, 8, 12, r)*.35+noise(h, w, 2.5, 5, r)*.16+np.clip(rel, -2, 2)*.14; e = 1-np.sqrt((u*1.05)**2+(v*1.08)**2); al = smooth(.02, .8, e*1.55+f*.30*np.clip(e*3, 0, 1)-.10); lw = pc-cv2.GaussianBlur(pc, (0, 0), 30); pc = lw*1.15+np.array([206, 228, 240], np.float32)*(1-.05*(n % 3))
        else:                                                      # rain: a few hairs of the brush, dragged
            f = noise(h, w, 7, 150, r)*.8+noise(h, w, 2.4, 70, r)*.5; e = np.minimum(np.clip((1-np.abs(v))/.75, 0, 1), np.minimum(np.clip((u+1)/.35, 0, 1), np.clip((1-u)/.8, 0, 1))); al = smooth(.25, .95, e*.95+f*.27-.05); pc = pc*.7+pc.mean((0, 1))*.3
        al = al*np.clip(np.minimum((1-np.abs(u))/.05, (1-np.abs(v))/.08), 0, 1); m = (pc*al[..., None]).sum((0, 1))/al.sum(); mean.append([round(float(q), 1) for q in m[::-1]]); j, i = divmod(n, cols); at[j*h:j*h+h, i*w:i*w+w, :3] = np.clip(pc, 0, 255); at[j*h:j*h+h, i*w:i*w+w, 3] = enc(al)
    Image.fromarray(cv2.cvtColor(at, cv2.COLOR_BGRA2RGBA)).save(f"{p.web}/veils.webp", quality=62, alpha_quality=50, method=6); a = at[..., 3:]/255.; p.save("veils.png", cv2.resize((np.array([70, 74, 92])*(1-a)+at[..., :3]*a).astype(np.uint8), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA)); return mean
mean = veils()
# The storm carried on round the horizon: cream and grey-gold, with rents of blue-violet, all dragged down to the left like the rain. A little warmer and lighter over the river in the west (yaw -100), where it is going to open.
from panorama import Pan, lerp
slant = lambda az, el: np.arctan2(.8, .95*np.cos(az)); pan = Pan(p, 5, slant)
def storm(az, el):
    e = np.degrees(el); f = lambda k, st=1.: pan.field(az, el, k, stretch=st); west = np.exp(-((np.angle(np.exp(1j*(az+1.745))))/.8)**2)*np.exp(-((e-7)/15)**2); c = lerp(np.full(az.shape+(3,), 1.)*np.array([146, 166, 178.]), [184, 202, 211], smooth(-1., 1.2, f(4.)))      # BGR
    c = lerp(c, [128, 168, 194], .7*smooth(.3, 1.7, f(5.))); c = lerp(c, [142, 140, 142], .85*smooth(.1, 1.6, f(3.6)+.35*np.cos(az-2.3))*(1-.7*west)); c = lerp(c, [178, 156, 134], .8*smooth(.6, 1.9, f(5.5)+.2*smooth(20, 60, e))); c = lerp(c, [210, 224, 232], .85*smooth(.8, 2.1, f(6., 1.4))); c = lerp(c, [112, 128, 146], .5*smooth(1.1, 2.3, f(6.)))
    c = lerp(c, [152, 206, 232], .55*west*smooth(-1.6, .8, f(6.))); return np.clip(lerp(c, [152, 158, 158], .45*smooth(9, -4, e)*(1-west)), 0, 255)
p.sky(colour=storm, scale=1.5, angle=slant)
b = [v for v in p.sprites[0]["box"]]
p.export(scene=dict(tx=TX, veils=mean, boat=[(b[0]+b[2])/2, b[3], b[2]-b[0], b[3]-b[1]]), thumb=flat, quality=80, atlas_quality=60)

# the soft edges of the strokes take most of the file; they may be pressed harder than the paint
from PIL import Image
Image.fromarray(cv2.cvtColor(p.atlas_img, cv2.COLOR_BGRA2RGBA)).save(f"{p.web}/strokes.webp", quality=72, alpha_quality=40, method=6); print("strokes.webp", os.path.getsize(f"{p.web}/strokes.webp")/1e6)
