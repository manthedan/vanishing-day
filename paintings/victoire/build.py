import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, f"{HERE}/../../tools"]
from paint import *
import land as L, labels as K
from labels import *
STEP = sys.argv[1] if len(sys.argv) > 1 else "all"
p = Painting("victoire", "cleveland.jpg", crop=(.004, .005, .994, .994), hor=800, hw=1.7, eye=L.EYE, longest=3840); assert p.H == L.A.H
K.cleveland(p); p.show_labels()
if STEP == "labels": sys.exit()
def snap(p, band=9):                                           # let the drawn borders slide to the nearest edge in the paint
    f = cv2.bilateralFilter(p.small, 9, 40, 7); k = np.ones((2*band+1,)*2, np.uint8); same = cv2.erode(p.cls, k) == cv2.dilate(p.cls, k); thin = np.isin(p.cls, [TWIG]); mk = np.where(same | thin, p.cls.astype(np.int32)+1, 0); near = cv2.dilate(thin.astype(np.uint8), k) > 0; mk[near] = p.cls[near].astype(np.int32)+1
    out = cv2.watershed(f, mk.copy()); bad = out <= 0; out = out-1; out[bad] = p.cls[bad]; p.cls[:] = out.astype(np.uint8)
snap(p); p.show_labels("labels2.png")
D, I, faces = L.raster(L.A, {k: v[0] for k, v in L.meshes().items()}); Dn = cv2.erode(np.minimum(D, 1e6).astype(np.float32), np.ones((25, 25)))
st = p.find_strokes(size=1.55, seed=2); x, y, kind = st[:, 0], st[:, 1], st[:, 5].astype(int); xi, yi = np.clip(x, 0, 1599).astype(int), np.clip(y, 0, p.H-1).astype(int); rng = np.random.default_rng(3)
def ball(x, y, c, r):                                          # depth of the front of an egg, or of its middle where the ray misses it
    dx, dy = (x-800)/p.F, (p.hor-y)/p.F; a = (dx/r[0])**2+(dy/r[1])**2+(1/r[2])**2; b = -2*(dx*c[0]/r[0]**2+dy*(c[1]-p.eye)/r[1]**2+c[2]/r[2]**2); q = (c[0]/r[0])**2+((c[1]-p.eye)/r[1])**2+(c[2]/r[2])**2-1; d = b*b-4*a*q; return np.where(d > 0, (-b-np.sqrt(np.maximum(d, 0)))/2/a, c[2])
def put(px, py, z, rx, ry, rz): return dict(c=[(px-800)/p.F*z, p.eye+(p.hor-py)/p.F*z, z], r=[rx/p.F*z, ry/p.F*z, rz])
TREES = {TA: put(467, 690, 12.6, 124, 182, 1.0), TB: put(778, 790, 19.0, 110, 140, 1.45), TC: put(1181, 770, 15.7, 240, 176, 2.3), THICK: put(540, 930, 11.4, 175, 150, 1.1), BUSH: put(284, 768, 19.4, 62, 62, .8)}
ground = L.A.ground(x, y); z = np.minimum(ground, 29.)
far = np.minimum(D[yi, xi], np.where(ground < 399, ground, 1e9)); far = np.where(far > 1e5, Dn[yi, xi], far); m = kind == FAR; z[m] = np.minimum(far[m], 420); z[kind == SKY] = 600
for k, q in TREES.items(): m = kind == k; z[m] = ball(x[m], y[m], q["c"], q["r"]) if k != THICK else np.minimum(ball(x[m], y[m], q["c"], q["r"]), ground[m])
m = kind == WOOD; z[m] = 24+1.5*np.sin(x[m]/45.)*np.sin(y[m]/60.+1)
m = kind == PINE; z[m] = 13.2+1.1*np.sin(x[m]/70.+y[m]/90.)+.8*rng.uniform(-1, 1, m.sum()); m = kind == TWIG
z[m] = np.select([y[m] < 1036, x[m] < 565, x[m] < 800, x[m] < 920], [15.6, 9.8, 8.9, 9.1], 8.0); m &= y < 1036; z[m & (x < 700)] = np.where(x[m & (x < 700)] < 565, 9.8, 8.9)
ls = lab_of(cv2.GaussianBlur(p.small, (0, 0), 3))[yi, xi]; near, lb = cv2.distanceTransformWithLabels((~np.isin(p.cls, [PINE, WOOD, TA, TB, TC, THICK, BUSH])).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
inv = np.zeros(lb.max()+1, np.int64); ys, xs = np.where(near == 0); inv[lb[ys, xs]] = ys*1600+xs; m = np.isin(kind, [FAR, SKY]) & (ls[:, 0] < np.where(kind == SKY, 41, 37)) & (ls[:, 2] > np.where(kind == SKY, -13, -9)) & (near[yi, xi] < 46); at = inv[lb[yi[m], xi[m]]]; kind[m] = p.cls[at//1600, at % 1600]      # dark flecks beside a tree are the tree's own leaves, not marks on the mountain
own = np.where(np.isin(st[:, 5], [PINE, WOOD, TA, TB, TC, THICK, BUSH]))[0]; from scipy.spatial import cKDTree; z[m] = z[own][cKDTree(st[own, :2]).query(st[m, :2])[1]]; print("flecks given back to the trees", m.sum())
p.canvas(z, np.where(kind == UNDER, EARTH, kind))
if STEP == "canvas": sys.exit()
c = p.candidates(n=110000, min_len=30, max_len=230, max_wid=52, aspect=(1.45, 5.5), coherence=.22, thr=11.); k, Lc, a, b = c["kind"], c["L"], c["a"], c["b"]; hue = np.degrees(np.arctan2(b, a)) % 360; ch = np.hypot(a, b)
MO = L.meshes(); EARTHY = np.isin(k, [EARTH, UNDER]); LEAF = np.isin(k, [PINE, WOOD, TA, TB, TC, THICK, BUSH]); FARK, SKYK = k == FAR, k == SKY; CELL, COLS = (288, 112), 14; fat = c["len"]/c["wid"] < 4.6; big = fat & (c["len"]*c["wid"] > 5200); mid_ = fat & (c["len"]*c["wid"] > 3600)      # big: paint enough to be seen from close by

# ---------- the stroke library: Cleveland's planes, Cleveland's contour lines, and what only the Courtauld picture has ----------
books = []
def book(P, groups, **o): P.library(groups, cell=CELL, cols=COLS, apart=20, look_at=420, calm=("sky",), **o); books.append((P.atlas_img, P.atlas)); P.save(f"library{len(books)}.png", cv2.imread(f"{P.build}/library.png"))
book(p, dict(earth_orange=(EARTHY & (a > 7) & (b > 17) & (Lc > 44) & big, 38), earth_red=(EARTHY & (a > 12) & (Lc < 50) & big, 20), earth_light=(EARTHY & (Lc > 61) & big, 20), earth_blue=((EARTHY | FARK) & (b < -2) & (Lc < 58) & (y_ := c["y"] > 700) & big, 22), earth_green=((EARTHY | (k == THICK)) & (a < -5) & (b > 2) & (Lc > 30) & big, 18),
    green_dark=(LEAF & (Lc < 32) & (Lc > 19) & (a < -3) & mid_, 40), green_mid=(LEAF & (Lc >= 32) & (Lc < 43) & (a < -5) & mid_, 40), green_light=((LEAF | EARTHY) & (Lc >= 39) & (a < -3) & (b > 4) & fat & (c["len"]*c["wid"] > 2000), 22), tree_black=(LEAF & (Lc < 21) & fat, 14),
    mount_blue=(FARK & (b < -8) & fat, 34), mount_grey=(FARK & (ch < 8) & (Lc > 46) & fat, 24), mount_rose=(FARK & (a > 1) & (Lc > 44) & fat, 24), mount_cream=(FARK & (Lc > 61) & (b > 1) & fat, 14), mount_green=(FARK & (a < -7) & (b > -5) & fat, 14),
    sky_blue=(SKYK & (b < -20) & fat, 32), sky_teal=(SKYK & (b >= -20) & (b < -12) & fat, 32), sky_green=(SKYK & (b >= -12) & fat, 16)))
c2 = p.candidates(n=60000, min_len=60, max_len=260, max_wid=15, aspect=(5.5, 30), coherence=.4, thr=12.); m = (c2["L"] < 36) & (c2["b"] < 6) & (c2["wid"] < 9); book(p, dict(line=(m & (c2["kind"] != SKY), 14)))
q = Painting("victoire", "courtauld.jpg", crop=[(50, 30), (5980, 26), (5964, 4300), (66, 4300)], hor=680, hw=1600*3.2/2/L.B.F, eye=1.6, longest=2560); K.courtauld(q); assert q.H == L.B.H
c3 = q.candidates(n=60000, min_len=26, max_len=200, max_wid=40, aspect=(1.8, 9), coherence=.25, thr=11.); k3 = c3["kind"]; E3 = (k3 == EARTH) & (c3["y"] > 740)
book(q, dict(field_green=(E3 & (c3["a"] < -14) & (c3["b"] > 8), 20), field_ochre=(E3 & (c3["a"] > -4) & (c3["b"] > 22) & (c3["L"] > 48), 18), needle=(np.isin(k3, [PINE, WOOD]) & (c3["a"] < -6) & (c3["L"] < 44) & (c3["len"]/c3["wid"] > 3), 20), bark=((k3 == TWIG) & (c3["L"] < 48), 16)))
atlas = dict(size=[CELL[0]*COLS, sum(i.shape[0] for i, _ in books)], ranges={}, strokes=[]); y0 = 0
for im, at in books:
    n = len(atlas["strokes"]); atlas["ranges"].update({g: [r[0]+n, r[1]] for g, r in at["ranges"].items()}); atlas["strokes"] += [[s[0], s[1]+y0, *s[2:]] for s in at["strokes"]]; y0 += im.shape[0]
print("library", len(atlas["strokes"]), atlas["size"])

# ---------- the Courtauld picture, cut into strokes and set at its own depths ----------
sq = q.find_strokes(size=1.45, seed=6); x2, y2, kq = sq[:, 0], sq[:, 1], sq[:, 5].astype(int); xi2, yi2 = np.clip(x2, 0, 1599).astype(int), np.clip(y2, 0, q.H-1).astype(int); DB, IB, facesB = L.raster(L.B, {n: v[1] for n, v in MO.items()}); DBn = cv2.erode(np.minimum(DB, 1e6).astype(np.float32), np.ones((25, 25)))
g2 = L.B.ground(x2, y2); mt = DB[yi2, xi2]; mt = np.where(mt > 1e5, DBn[yi2, xi2], mt); z2 = np.minimum(g2, np.where(mt > 1e5, 420, mt)); z2[kq == SKY] = 500
box = lambda x0, y0, x1, y1: (x2 > x0) & (x2 < x1) & (y2 > y0) & (y2 < y1) & (kq == EARTH)
for bx, d in (((235, 760, 400, 925), 76), ((400, 845, 545, 925), 78), ((1010, 990, 1050, 1045), 52), ((1030, 865, 1100, 925), 76), ((560, 850, 615, 885), 84), ((1190, 705, 1600, 750), 148)): z2[box(*bx)] = np.minimum(z2[box(*bx)], d)
wob = lambda s=0: np.sin(x2/83.+s)*np.sin(y2/61.+1+s); m = kq == PINE; z2[m] = 6.3+.9*wob()[m]+.5*rng.uniform(-1, 1, m.sum()); z2[kq == WOOD] = (6.2+.5*wob(2))[kq == WOOD]; m = kq == TWIG; z2[m] = 5.4+np.clip((x2[m]-240)/500, 0, 1)*.7
near_ = cv2.dilate(np.isin(cv2.resize(q.cls.astype(np.uint8), (1600, q.H), interpolation=cv2.INTER_NEAREST), [PINE, WOOD, TWIG]).astype(np.uint8), np.ones((5, 5))); fr = np.zeros(len(x2))      # far strokes that carry an edge of the pine in their paint: only for who stands on the very spot
for u, v in ((u, v) for u in (-.45, -.22, 0, .22, .45) for v in (-.4, 0, .4)): cx, sx = np.cos(sq[:, 2]), np.sin(sq[:, 2]); fr += near_[np.clip(y2 + sx*u*sq[:, 3] + cx*v*sq[:, 4], 0, q.H-1).astype(int), np.clip(x2 + cx*u*sq[:, 3] - sx*v*sq[:, 4], 0, 1599).astype(int)] / 15
edge_ = (fr > .1) & (z2 > 12); print("pine edges in far strokes", edge_.sum(), "of", len(x2))
rows = np.stack([x2*10, y2*10, (sq[:, 2] % np.pi)*1000, sq[:, 3]*10, sq[:, 4]*10, np.clip(z2, .5, 640)*100, kq + 100*edge_, sq[:, 6]], 1); rows = rows[np.argsort(sq[:, 6], kind="stable")]; np.clip(rows, 0, 65535).astype("<u2").tofile(f"{p.web}/view2.bin")
cv2.imwrite(f"{p.web}/courtauld.jpg", q.big, [cv2.IMWRITE_JPEG_QUALITY, 80])

# ---------- the mountain: every facet a group of parallel patches, with a place and a colour in each of the two pictures ----------
def soft(P, s=5): return cv2.GaussianBlur(P.small, (0, 0), s)
def turn(P):                                                   # direction of the brushwork, 1600 wide
    g = cv2.cvtColor(P.small, cv2.COLOR_BGR2GRAY).astype(np.float32); u, v = cv2.Scharr(g, cv2.CV_32F, 1, 0), cv2.Scharr(g, cv2.CV_32F, 0, 1); A_, D_, O_ = [cv2.GaussianBlur(t, (0, 0), 13) for t in (u*u, v*v, u*v)]; return .5*np.arctan2(2*O_, A_-D_)+np.pi/2
bA, bB, tA, tB = soft(p), soft(q), turn(p), turn(q); facesA = faces; ids = {f: i for i, f in enumerate(faces)}; assert facesA == facesB; rm = np.random.default_rng(12); unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
GA, GB = L.A, L.B; mount = []; lines = []; okA = np.isin(p.cls, [FAR]); okB = np.isin(q.cls, [FAR, EARTH])
def look(eye, I, ok, X, f): x, y, z = eye.px(X[0], X[1], X[2]); xi, yi = int(x), int(y); return (xi, yi) if 3 < x < 1597 and 3 < y < eye.H-3 and I[yi, xi] == f and ok[yi, xi] and z > 5 else None
def aim(eye, X, U, V, th):                                     # the direction in the facet's plane that looks like angle th in the picture
    o = np.array(eye.px(*X)[:2]); J = np.stack([np.array(eye.px(*(X+U))[:2])-o, np.array(eye.px(*(X+V))[:2])-o], 1)
    if abs(np.linalg.det(J)) < .05*np.linalg.norm(J[:, 0])*np.linalg.norm(J[:, 1]): return None
    s = np.linalg.solve(J, [np.cos(th), np.sin(th)]); return unit(s[0]*U+s[1]*V)
for name, (PA, PB, _, _) in MO.items():
    R = PA.shape[1]-1
    for i in range(PA.shape[0]-1):
        for r in range(R):
            f = ids[(name, i, r)]; Q = [np.array([P[i, r], P[i+1, r], P[i, r+1], P[i+1, r+1]]) for P in (PA, PB)]; fh = rm.random(); n = 0
            fr = []
            for P in Q:                                        # along the crest, down the slope, and the normal
                U = unit((P[1]-P[0]+P[3]-P[2])/2); V = (P[2]-P[0]+P[3]-P[1])/2; V = unit(V-U*(U@V)); N = unit(np.cross(U, V)); fr.append((U, V, N if N[2] < 0 else -N))
            wu, hv = np.linalg.norm(Q[0][1]-Q[0][0]+Q[0][3]-Q[0][2])/2, np.linalg.norm(Q[0][2]-Q[0][0]+Q[0][3]-Q[0][1])/2; mid = [P.mean(0) for P in Q]; Ls = float(np.clip(.62*np.hypot(wu, hv), 9, 26)); W = Ls*.40; n = int(np.clip(2.7*wu*hv/(Ls*W*.72), 5, 26)); ph = rm.choice([-.95, -.6, .75, 1.1])+rm.normal()*.12; ax = []
            for (eye, I, ok, th), X, (U, V, N) in zip(((GA, I, okA, tA), (GB, IB, okB, tB)), mid, fr):
                s = look(eye, I, ok, X, f); d = aim(eye, X, U, V, th[s[1], s[0]]) if s else None; ax.append(unit(U*np.cos(ph)+V*np.sin(ph)) if d is None else d)
            for j in range(n):
                s, t = (j+.5+rm.normal()*.25)/n, rm.random(); s, t = (s, t) if j % 2 else (t, s); s, t = np.clip(s, .04, .96), np.clip(t, .04, .96)
                if r == 0: t = max(t, min(.55, W*.55/hv+.04))   # nothing sticks out over the skyline
                X = [P[0]*(1-s)*(1-t)+P[1]*s*(1-t)+P[2]*(1-s)*t+P[3]*s*t for P in Q]; col = []
                for (eye, I, ok, im), Y in zip(((GA, I, okA, bA), (GB, IB, okB, bB)), X): z_ = look(eye, I, ok, Y, f); col.append(im[z_[1], z_[0]].astype(float)[::-1] if z_ else None)
                mount.append(dict(X=X, ax=[unit(v+rm.normal(size=3)*.07) for v in ax], n=[v[2] for v in fr], L=Ls*rm.uniform(.8, 1.2)*(.8 if r == 0 else 1), W=W*rm.uniform(.85, 1.2), col=col, part=name, h=(r+t)/R, f=f, fh=fh, step=(j/max(n-1, 1)-.5), line=0))
    for P2 in ((PA, PB),):                                     # the skyline, drawn, broken off and drawn again
        for again in range(3):
            S = PA.shape[0]; t = rm.uniform(0, .6)
            while t < S-1.05:
                i = int(t); u = t-i
                if min(abs(P[i+1, 0, 1]-P[i, 0, 1])/max(np.hypot(*(P[i+1, 0]-P[i, 0])[[0, 2]]), .1) for P in P2) > .9: t += .5; continue        # nothing stands up like a pole
                seg = [np.linalg.norm(P[i+1, 0]-P[i, 0]) for P in P2]; mount.append(dict(X=[P[i, 0]*(1-u)+P[i+1, 0]*u+np.array([0, (.5-again*.9)+rm.normal()*.5, -1.5]) for P in P2], ax=[unit(P[i+1, 0]-P[i, 0]+rm.normal(size=3)*.3) for P in P2], n=[np.array([0, 0, 0.])]*2, L=float(np.clip(seg[0]*1.25, 10, 26)), W=rm.uniform(1.5, 2.6)*(.7 if again else 1), col=[np.array([44, 62, 92.])*rm.uniform(.75, 1.25), np.array([62, 74, 84.])*rm.uniform(.75, 1.2)], part=name, h=0, f=-1, fh=rm.random(), step=0, line=1)); t += rm.uniform(.5, 1.0)*(1 if rm.random() < .8 else 1.9)
        for i in range(1, PA.shape[0]-1):                      # and some of the ridges that come down from it
            if rm.random() < .30:
                for r in range(1, min(R-1, 1+rm.integers(1, 4))): mount.append(dict(X=[(P[i, r]+P[i, r+1])/2+np.array([0, .6, -1.2]) for P in P2], ax=[unit(P[i, r+1]-P[i, r]+rm.normal(size=3)*.8) for P in P2], n=[np.zeros(3)]*2, L=float(np.clip(np.linalg.norm(PA[i, r+1]-PA[i, r])*.95, 8, 26)), W=rm.uniform(1.0, 1.9), col=[np.array([66, 88, 116.])*rm.uniform(.8, 1.25), np.array([84, 96, 100.])*rm.uniform(.8, 1.2)], part=name, h=0, f=-1, fh=rm.random(), step=0, line=1))
for e in (0, 1):                                               # planes neither picture shows take their colour from painted ones at the same height, one colour to a facet, shifting in steps
    seen = [m for m in mount if not m["line"] and m["col"][e] is not None]; pool = {}; own = {}
    for m in seen: pool.setdefault(m["part"], []).append((m["h"], m["col"][e])); own.setdefault(m["f"], []).append(m["col"][e])
    allp = [v for l in pool.values() for v in l]; base = {}
    for m in mount:
        if m["col"][e] is None:
            f = m["f"]
            if f not in base:
                if len(own.get(f, ())) > 1: base[f] = np.mean(own[f], 0)
                else:                                          # the nearest planes he did paint on the same hill
                    nm, i0, r0 = faces[f]; near = sorted((abs(faces[g][1]-i0)*.8+abs(faces[g][2]-r0)*1.6+rm.random()*1.2, g) for g in own if g >= 0 and faces[g][0] == nm and len(own[g]) > 1)[:3]
                    if near: base[f] = np.mean([np.mean(own[g], 0) for _, g in near], 0)*rm.uniform(.93, 1.08); m["col"][e] = base[f]*(1+m["step"]*.22)+np.array([1, 0, -1.])*m["step"]*14; continue
                    l = pool.get(m["part"]) or allp; w = np.array([abs(v[0]-m["h"]) for v in l]); base[f] = l[rm.choice(np.argsort(w)[:max(12, len(l)//6)])][1]
            m["col"][e] = base[f]*(1+m["step"]*.22)+np.array([1, 0, -1.])*m["step"]*14
print("mountain strokes", len(mount), "seen in A", sum(m["f"] in own for m in mount)); ln = atlas["ranges"]["line"]; mg = [i for g_ in ("mount_blue", "mount_grey", "mount_rose", "mount_cream", "mount_green") for i in range(atlas["ranges"][g_][0], sum(atlas["ranges"][g_]))]; T = np.array([s[4:7] for s in atlas["strokes"]])
out = np.zeros(len(mount), dtype=[("p", "<i2", 6), ("q", "u1", 20), ("s", "<u2", 2)])
for o, m in zip(out, mount):
    d = np.abs(T[mg]-m["col"][0]).sum(1)+.8*np.abs(T[mg]-m["col"][1]).sum(1)+rm.random(len(mg))*40; i = ln[0]+rm.integers(ln[1]) if m["line"] else mg[int(np.argmin(d))]; o["p"] = np.round(np.concatenate(m["X"])*50).clip(-32767, 32767); o["q"] = np.concatenate([(np.concatenate([*m["ax"], *m["n"]])*127+128).clip(0, 255), np.concatenate(m["col"]).clip(0, 255), [m["fh"]*255, m["line"]]]).round(); o["s"] = (i, round(m["L"]*100)*1); o["q"][19] = m["line"]+2*min(int(m["W"]*8), 126)
out = out[np.random.default_rng(1).permutation(len(out))]; out.tofile(f"{p.web}/mount.bin")

# ---------- the ground from above ----------
G = Map(-130, -70, 260, 512); X, Z = G.X, G.Z; Y = L.land(X, Z); rg = np.random.default_rng(21); lab3 = lambda im: im.astype(np.float32)
def cells(sx, sz, rot, seed):                                  # patches of land: which one each spot is in (a jittered grid, turned)
    r = np.random.default_rng(seed); u, v = (X*np.cos(rot)-Z*np.sin(rot))/sx+40, (X*np.sin(rot)+Z*np.cos(rot))/sz+60; jx = r.uniform(-.34, .34, (200, 200, 2)); best = np.full(X.shape, 1e9); who = np.zeros(X.shape, int)
    for a_ in (-1, 0, 1):
        for b_ in (-1, 0, 1): i, j = np.floor(u).astype(int)+a_, np.floor(v).astype(int)+b_; i, j = i % 200, j % 200; uu, vv = np.floor(u)+a_+.5+jx[i, j, 0], np.floor(v)+b_+.5+jx[i, j, 1]; d = np.maximum(np.abs(u-uu), np.abs(v-vv)); m = d < best; best[m] = d[m]; who[m] = (i*200+j)[m]
    return who
def pal(P, mask, n=40000, s=6, seed=1): im = soft(P, s); ys, xs = np.where(mask); i = np.random.default_rng(seed).integers(0, len(ys), n); return im[ys[i], xs[i]].astype(np.float32)
YY, XX = np.mgrid[0:p.H, 0:1600]; earth = pal(p, (p.cls == EARTH) & ((XX < 520) | (YY > 1010)), s=3.5); YQ, XQ = np.mgrid[0:q.H, 0:1600]; qe = q.cls == EARTH; fields = pal(q, qe & (YQ > 760) & (YQ < 1060) & (XQ > 560), s=8); scrub = np.vstack([pal(q, qe & (YQ > 960) & (XQ > 250) & (XQ < 900), s=7)[:20000], pal(p, (p.cls == EARTH) & (YY > 1050))[:20000]])[rg.permutation(40000)]; hill = pal(q, (YQ > 640) & (YQ < 760) & (XQ > 560) & ((q.cls == FAR) | qe), s=8)
C = earth[cells(2.6, 2.0, .5, 1)]; far_ = smooth(56, 70, Z+4*np.sin(X/9.)); sl = smooth(29, 37, Z+3*np.sin(X/6.+1))*(1-far_); C2 = fields[cells(17, 6.5, -.16, 2)]*.8+fields[cells(5, 3, -.16, 5)]*.2; C3 = scrub[cells(3.4, 3.0, .2, 3)]; C4 = hill[cells(22, 8, .1, 4)]; hi = smooth(112, 138, Z)
mixc = lambda a_, b_, t: a_*(1-t[..., None])+b_*t[..., None]; C = mixc(mixc(mixc(C, C3, sl), C2, far_), C4, hi); C = mixc(C, C3, smooth(-34, -52, Z)*.8)
bx, by, bd = L.B.px(X, Y, Z); inb = (bx > 4) & (bx < 1595) & (by > 700) & (by < q.H-4) & (bd > 4); xs, ys = np.clip(bx, 0, 1599).astype(int), np.clip(by, 0, q.H-1).astype(int); gd = L.B.ground(XQ[::4, ::4], YQ[::4, ::4]); gd = cv2.resize(gd.astype(np.float32), (1600, q.H)); vis = inb & (np.abs(gd[ys, xs]/np.maximum(bd, 1)-1) < .035) & qe[ys, xs]
wB = gaussian_filter(vis.astype(np.float32), 1.5)*vis*np.maximum(smooth(30, 44, Z), 1-smooth(9, 15, np.hypot(X-L.B.x, Z-L.B.z))); C = mixc(C, soft(q, 4)[ys, xs].astype(np.float32), wB)
ax_, ay_, ina = G.seen(p, 0.); xs, ys = np.clip(ax_, 0, 1599).astype(int), np.clip(ay_, 0, p.H-1).astype(int); okp = np.isin(p.cls, [EARTH, TWIG]); wA = gaussian_filter((ina & okp[ys, xs]).astype(np.float32), 1.)*ina*okp[ys, xs]*(1-smooth(24, 30, Z)); C = mixc(C, soft(p, 5)[ys, xs].astype(np.float32), wA)
road = [(0, 2), (.2, 7), (.95, 12), (1.0, 15.7), (1.6, 18), (2, 20), (3, 24), (4.2, 30), (3.6, 38), (-1, 46), (-6.5, 54), (-8, 62), (-4, 71), (3, 80), (10, 91), (17, 103), (27, 114), (36, 126), (42, 138), (45, 150), (48, 175)]
side = [(-8, 62), (-18, 65), (-30, 69), (-38, 71), (-45.3, 80.8), (-50.1, 90.6), (-55, 93.5)]; up_ = [(.2, 7.2), (-2.6, 9.2), (-6.2, 12), (-10, 15), (-16, 17.4), (-25, 19), (-35, 19), (-43, 17.6)]
sd, tx, tz = G.line(road, 1.15)
for pts, half in ((side, 1.2), (up_, .55)): s2, x2_, z2_ = G.line(pts, half); m = s2 < sd; sd[m], tx[m], tz[m] = s2[m], x2_[m], z2_[m]
pale = earth[np.argsort(lab_of(earth[None])[0, :, 0])[-9000:]][cells(2.2, 2.2, .3, 9) % 9000]; onroad = 1-smooth(-.3, .5, sd); keep = np.clip(wA*1.2, 0, 1); C = mixc(C, pale, onroad*.85*(1-keep)); C = np.clip(C, 0, 255)/255
G.write(p, [C[..., 2], C[..., 1], C[..., 0]], [np.clip(sd/16+.5, 0, 1), tx*.5+.5, tz*.5+.5]); cv2.imwrite(f"{p.build}/plan2.png", cv2.resize(np.clip(C*255, 0, 255).astype(np.uint8)[::-1], (1300, 1300), interpolation=cv2.INTER_NEAREST))

# ---------- the sky, all round ----------
p.sky(tone=((-6, .72), (5, .62), (18, .5), (40, .42), (90, .34)), wobble=((-6, .2), (15, .3), (60, .3), (90, .28)), scale=.8, hold=30.)
sk = cv2.imread(f"{p.web}/sky.png"); AZ, EL = p.sky_dirs(); dz = np.cos(EL)*np.cos(AZ); dz_ = np.where(dz > .05, dz, 1); u, v = 800+np.cos(EL)*np.sin(AZ)/dz_*p.F, p.hor-np.sin(EL)/dz_*p.F; ins = (dz > .05) & (u > -3) & (u < 1603) & (v > -3) & (v < p.H); clean = cv2.erode((p.cls == SKY).astype(np.uint8), np.ones((31, 31), np.uint8), borderType=cv2.BORDER_REPLICATE) > 0      # where trees or the mountain stand before the sky, carry the sky's own colour across
bad = ins & ~clean[np.clip(v, 0, p.H-1).astype(int), np.clip(u, 0, 1599).astype(int)]; bad |= (EL < np.radians(8)) & (np.abs(AZ) < .6); lab_s = lab_of(sk[:256]); bad |= cv2.dilate(((lab_s[..., 0] < 44) | (lab_s[..., 1] > -5)).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
_, lb = cv2.distanceTransformWithLabels(bad.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(~bad); lut = np.zeros((lb.max()+1, 3), np.float32); lut[lb[ys, xs]] = sk[ys, xs]; fill = np.stack([gaussian_filter(lut[lb][..., c_], 7) for c_ in range(3)], -1); sk[:256][bad] = fill[bad]; cv2.imwrite(f"{p.web}/sky.png", sk)

# ---------- palettes, dark to light, for the things that stand up ----------
def ramp(P, mask, n=64, s=2.5): im = soft(P, s)[mask]; o = np.argsort(lab_of(im[None].copy())[0, :, 0]); i = (np.linspace(.02, .985, n)*len(o)).astype(int); r = np.random.default_rng(3); return [[int(v) for v in im[o[np.clip(j+r.integers(-len(o)//80-1, len(o)//80+1), 0, len(o)-1)]][::-1]] for j in i]
bq = lambda x0, y0, x1, y1: (XQ > x0) & (XQ < x1) & (YQ > y0) & (YQ < y1)
pals = {n: ramp(p, p.cls == v) for n, v in dict(ta=TA, tb=TB, tc=TC, thick=THICK, bush=BUSH, wood=WOOD, pine=PINE, far=FAR).items()} | dict(needles=ramp(q, q.cls == PINE), bough=ramp(q, q.cls == WOOD), trunk=ramp(q, (q.cls == TWIG) & (XQ < 250)), copse=ramp(q, bq(1050, 800, 1440, 865)), shrubs=ramp(q, bq(430, 950, 900, 1100)), wall=ramp(q, bq(305, 835, 360, 885)), ridge=ramp(q, bq(900, 640, 1600, 700)))
stat = lambda P, m: lab_of(P.small)[m].mean(0); mean = lambda P, m: P.small[m].mean(0)[::-1]; skyA, skyB = mean(p, p.cls == SKY)/255, mean(q, (q.cls == SKY) & (YQ > 60))/255; print("sky means", skyA, skyB)
p.atlas_img, p.atlas = np.vstack([i for i, _ in books]), atlas

# ---------- what is hidden behind the trees ----------
def hidden_depth(x, y, kind): g_ = np.minimum(L.A.ground(x, y), 200.); d = D[np.clip(y, 0, p.H-1).astype(int), np.clip(x, 0, 1599).astype(int)]; return np.where(kind == SKY, 590., np.where(kind == FAR, np.minimum(np.where(d > 1e5, 300, d), 400), np.minimum(g_, 30.)))
front = np.isin(p.cls, [TA, TB, TC, THICK, BUSH, TWIG, PINE]); kb = p.cls.copy(); ridge_ = np.minimum(D, 1e6) < 1e5; kb[front] = np.where(ridge_[front] | (YY[front] > 800), np.where(YY[front] > 905, EARTH, FAR), SKY); wood_ = front & (XX < 330) & (YY > 300) & (YY < 800); kb[wood_] = FAR
if not os.path.exists(f"{p.build}/nobehind"): p.behind(front & (YY > 880), hidden_depth, kinds=kb, groups={EARTH: ["earth_orange", "earth_red", "earth_blue", "earth_green"], FAR: ["mount_blue", "mount_grey", "mount_green"]}, gap=15, size=1.7)
p.export(quality=77, atlas_quality=72, scene=dict(pal=pals, skyA=[round(float(v), 3) for v in skyA], skyB=[round(float(v), 3) for v in skyB], trees={int(n): v for n, v in TREES.items()}))
os.system(f"ls -la {p.web}")
