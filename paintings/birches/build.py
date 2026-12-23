import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
from trunks import BIG, THIN
import ornaments
p = Painting("birches", "wood.jpg", hor=256, hw=.88, crop=(0, 0, 1, .9997))
GROUND, WALL, GRASS, LEAVES, DARK, LOG, FLOWER = 4, 6, 7, 8, 9, 10, 11; FIRST_BIG, FIRST_THIN = 20, 40
big, thin = {n: FIRST_BIG+i for i, n in enumerate(BIG)}, {n: FIRST_THIN+i for i, n in enumerate(THIN)}
lab = lab_of(cv2.GaussianBlur(p.small, (0, 0), 1.2)); L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
def mask(*polys): m = np.zeros((p.H, p.W), np.uint8); [cv2.fillPoly(m, [np.array(q, np.int32)], 1) for q in polys]; return m > 0

# ---------- what is what ----------
p.cls[:] = GROUND
p.poly(WALL, [(0,0),(1600,0),(1600,400),(1500,392),(1440,394),(1390,392),(1280,384),(1200,376),(1150,372),(1100,372),(980,362),(900,352),(730,352),(600,356),(480,360),(420,358),(340,362),(95,360),(0,360)])
p.poly(GRASS, [(340,356),(420,352),(480,356),(600,352),(790,350),(790,360),(480,370),(420,372),(340,374)], [(1060,362),(1130,345),(1200,372),(1280,382),(1390,390),(1440,392),(1600,398),(1600,420),(1500,412),(1440,408),(1300,400),(1200,392),(1060,388)])
p.poly(LOG, [(975,384),(1040,372),(1092,390),(1118,440),(1090,452),(1010,446),(978,430)], [(1058,985),(1100,965),(1150,962),(1175,975),(1200,1018),(1202,1050),(1165,1052),(1168,1108),(1138,1106),(1108,1082),(1112,1052),(1085,1012),(1058,1005)], [(1345,893),(1353,905),(1360,915),(1410,925),(1426,958),(1422,986),(1390,986),(1336,976),(1332,922)], [(1600,1000),(1580,1005),(1562,1022),(1555,1050),(1520,1060),(1490,1088),(1482,1096),(1500,1112),(1560,1124),(1600,1112)], [(320,632),(352,624),(384,636),(390,646),(350,652),(322,650)])
def edge(rows): return [(a, y) for y, a, b in rows], [(b, y) for y, a, b in rows]
near = sorted([(BIG[n]["base"], n, 1) for n in BIG]+[(THIN[n][2], n, 0) for n in THIN])      # far ones first, near ones over them
for base, n, b in near:
    if b:
        q = BIG[n]; l, r = edge(q["rows"]); body = l+[(x, y) for x, y in q["foot"]]+r[::-1]; m = mask(body, *q.get("extra", []))
        lowest = max(y for y, *_ in q["rows"]); orange = (A > 7) & (B > 20) & (np.arange(p.H)[:, None] > lowest-(180 if n in ("T1", "T2") else 60)); hug = cv2.dilate((~m).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0      # near its edge, leaf-coloured paint is leaves
        m &= ~(cv2.morphologyEx((orange & hug).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0); p.cls[m] = big[n]
    else:
        pts, w, _ = THIN[n]; pts = np.array(pts, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; s = np.linspace(0, t[-1], int(t[-1]/2)); xs, ys = np.interp(s, t, pts[:, 0]), np.interp(s, t, pts[:, 1]); ww = np.interp(s/t[-1], np.linspace(0, 1, len(w)), w)
        p.poly(thin[n], [(a-b/2, y) for a, b, y in zip(xs, ww, ys)]+[(a+b/2, y) for a, b, y in zip(xs, ww, ys)][::-1])
p.poly(FIRST_BIG+len(BIG), [(0,1248),(12,1252),(18,1290),(36,1330),(60,1390),(90,1440),(130,1470),(165,1495),(210,1515),(240,1535),(262,1572),(272,1601),(0,1601)]); T0 = FIRST_BIG+len(BIG)
# leaves of the sapling, top left: light, clean greens. Dark boughs along the top.
zone = mask([(0,0),(520,0),(520,60),(440,75),(300,120),(250,140),(160,190),(90,240),(70,270),(0,330)]); green = (A < -9) & (L > 40) & (B > 4)
p.cls[zone & (cv2.morphologyEx(green.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) > 0)] = LEAVES
p.poly(LEAVES, *[[(x0,y0),(x1,y1),(x1+dx,y1+7),(x0+dx,y0+7)] for (x0,y0),(x1,y1),dx in [((40,250),(82,210),4),((78,212),(146,168),4)]])
zone = mask([(285,75),(440,62),(560,30),(790,0),(795,110),(740,100),(728,205),(662,215),(610,190),(540,180),(470,190),(350,150),(300,130)], [(915,0),(1440,0),(1442,96),(1350,104),(1240,96),(1150,100),(960,70),(915,90)], [(1130,96),(1210,96),(1220,225),(1140,215),(1100,240),(1095,180)]); dark = (cv2.GaussianBlur(L, (0, 0), 5) < 36) & (cv2.GaussianBlur(A, (0, 0), 5) < -3)
p.cls[zone & dark & ~np.isin(p.cls, [LEAVES, big["T2"], thin["S2"], thin["S3"]])] = DARK
# bluebells and other green things in front, to be lifted off
stand = mask([(1190,975),(1328,968),(1330,1240),(1300,1300),(1375,1600),(1225,1601),(1190,1400)], [(1335,995),(1450,1005),(1450,1130),(1420,1160),(1445,1420),(1440,1601),(1340,1601),(1345,1240)], [(1430,1220),(1601,1240),(1601,1601),(1430,1601)], [(505,1222),(745,1222),(745,1520),(505,1520)], [(700,1165),(850,1165),(850,1260),(700,1260)])
col = lab_of(cv2.GaussianBlur(p.small, (0, 0), .8)); flowers = stand & (((col[..., 1] < -6) & (col[..., 2] > 2)) | ((col[..., 2] < -7) & (col[..., 0] > 20) & (col[..., 0] < 75) & (np.arange(p.H)[:, None] < 1290) & (np.arange(p.W)[None] > 1200)))
flowers = cv2.morphologyEx(flowers.astype(np.uint8), cv2.MORPH_OPEN, np.ones((4, 4), np.uint8)); n_, lb_, st_, _ = cv2.connectedComponentsWithStats(flowers); flowers = np.isin(lb_, [i for i in range(1, n_) if st_[i, 4] > 160]) 

# ---------- where it is ----------
F, EYE = p.F, p.eye
def gz(y): return float(p.ground_z(np.array([800.]), np.array([float(y)]))[0])
def trunk(name):
    """A trunk of the painting in metres: foot (x, z), and for each height its middle (sideways from the foot) and half thickness."""
    if name in BIG:
        q = BIG[name]; ys, l, r = np.array(q["rows"], float).T; r = np.where(l < -20, l+(r-l)*1., r); z0 = gz(q["base"]); half = np.interp(q["base"]-(q["base"]-256)*.45, ys, (r-l)/2)/F*z0; zc = z0+half*1.1
    else: pts, w, base = THIN[name]; pts = np.array(pts, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; ys = pts[:, 1]; ww = np.interp(t/t[-1], np.linspace(0, 1, len(w)), w); l, r = pts[:, 0]-ww/2, pts[:, 0]+ww/2; z0 = gz(base); half = np.median(ww)/2/F*z0; zc = z0+half
    h = EYE+(256-ys)/F*zc; o = np.argsort(h); h, c, rad = h[o], (((l+r)/2-800)/F*zc)[o], ((r-l)/2/F*zc)[o]; low = min(.3 if name in BIG else .1, h[-1]*.5); x0 = float(np.interp(low, h, c)); return dict(name=name, x=x0, z=zc, front=z0, r=float(np.interp(1.2, h, rad)), h=h, c=c-x0, rad=rad, top=float(h[-1]))
TR = {n: trunk(n) for n in [*BIG, *THIN]}
if __name__ == "__main__":
    flowers_grown = cv2.dilate(flowers.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    zones = dict(bell1=(1190, 960, 1332, 1601), bell2=(1332, 990, 1470, 1601), right=(1470, 1200, 1601, 1601), fern=(500, 1220, 750, 1520), tuft=(700, 1160, 850, 1262)); n = {}
    for k, (x0, y0, x1, y1) in zones.items(): m = np.zeros_like(flowers_grown); m[y0:y1, x0:x1] = flowers_grown[y0:y1, x0:x1]; n[k] = p.lift(m)
    p.heal(flowers_grown, reach=150); p.save("healed.png", p.small); st = p.find_strokes(size=1.1, thin_top=.66); x, y, kind = st[:, 0], st[:, 1], st[:, 5].astype(int); z = p.ground_z(x, y, far=35.8)
    names = {**{v: k for k, v in big.items()}, **{v: k for k, v in thin.items()}}
    for k in np.unique(kind):
        m = kind == k
        if k in names:
            t = TR[names[k]]; hh = EYE+(256-y[m])/F*t["z"]; dx = (x[m]-800)/F*t["z"]-t["x"]-np.interp(hh, t["h"], t["c"]); rad = np.interp(hh, t["h"], t["rad"]); f = t["z"]-np.sqrt(np.maximum(rad**2-dx**2, .02*rad**2)); g = p.ground_z(x[m], y[m], far=60); z[m] = np.minimum(f, g)-.004
        elif k == WALL: z[m] = 35.8
        elif k == GRASS: z[m] = np.clip(z[m], 0, 35.4)
        elif k == LEAVES: z[m] = 4.3
        elif k == DARK: z[m] = np.where((x[m] > 636) & (x[m] < 745), 7.6, np.where(x[m] < 940, 13.6, np.where(x[m] < 1120, 12.5, 10.6)))
        elif k == T0: z[m] = np.minimum(z[m], 3.75)-.02
        elif k == LOG: z[m] = z[m]-.06
    p.canvas(z)
    zz = {"bell1": 1590, "bell2": 1590, "right": 1590, "fern": 1500, "tuft": 1255}; 
    c = p.candidates(n=140000, min_len=18, max_len=110, max_wid=30, aspect=(1.7, 9), coherence=.22); k, L_, a_, b_, an, xx, yy = [c[q] for q in ("kind", "L", "a", "b", "ang", "x", "y")]; lev = np.abs((an+90) % 180-90) < 32; up = np.abs(an-90) < 32; G = (k == GROUND) & lev & (yy > 480)
    fol = (k == LEAVES) & (c["len"]/c["wid"] < 3.6); trunkish = (k >= FIRST_BIG) & (k < T0)
    p.library({"gold": (G & (L_ > 58) & (b_ > 34) & (a_ < 24), 42), "orange": (G & (a_ >= 18) & (b_ > 34) & (L_ > 46), 42), "rust": (G & (a_ > 16) & (L_ <= 46), 34), "pale": (G & (L_ > 66) & (b_ < 34), 34), "plum": (G & (L_ < 48) & (a_ < 16) & (b_ < 16) & (a_ > 1), 24), "blue": (G & (b_ < 6) & (L_ > 40), 20), "olive": (G & (a_ < 2) & (b_ > 14), 22),
      "light": (fol & (L_ > 56) & (a_ < -14), 30), "leaf": (fol & (L_ <= 56) & (a_ < -12), 32), "teal": ((k == LEAVES) & (b_ < 10) & (a_ < -11), 12), "dark": ((k == DARK) & (L_ < 40), 28), "moss": (trunkish & up & (a_ < -4), 26), "bark": (trunkish & lev & (L_ > 52), 24)}, cell=(144, 64), cols=16, apart=14)
    far, near = [cv2.GaussianBlur(p.small, (0, 0), 3)[a:b][p.cls[a:b] == GROUND].mean(0)[::-1] for a, b in ((372, 470), (700, 1500))]
    rows = np.linspace(0, 2.3, 48); T = [dict(n=t["name"], x=round(t["x"], 3), z=round(t["z"], 3), r=round(t["r"], 4), top=round(t["top"], 2), c=[round(float(v), 4) for v in np.interp(rows, t["h"], t["c"])], w=[round(float(v), 4) for v in np.interp(rows, t["h"], t["rad"])]) for t in TR.values()]
    ornaments.append(p); spr = {k: p.sprites[i]["img"] for k, i in n.items()}; im, uv = ornaments.sheet(spr); from PIL import Image; Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA)).save(f"{p.web}/orn.webp", quality=84, method=6, exact=True)
    stand = {k: dict(box=p.sprites[i]["box"], z=round(gz(zz[k]), 3)) for k, i in n.items()}; p.sprites = []; p.save("painting_full.png", p.big)
    p.export(quality=80, atlas_quality=80, scene=dict(trunks=T, stand=stand, orn=uv, bark=json.load(open(f"{p.build}/bark.json")), far=[round(float(v), 3) for v in far/near])); p.show_labels()
