"""Improvisation 26 (Rowing), 1912, taken apart into its forms: clouds of colour, red contours and black lines, each to hang in the air at its own depth. Used by build.py."""
from paint import *
import copy
W2, H2 = 2000, 1808                                                            # the scan; everything below is read off it in its own pixels
CUT = (.004, .004, .996, .996)
def to(pts): q = np.array(pts, float); return np.stack([(q[:, 0]/W2-CUT[0])/(CUT[2]-CUT[0])*1600, (q[:, 1]/H2-CUT[1])/(CUT[3]-CUT[1])*1600*H2/W2], 1)
# name: (metres away, slope across, slope down (metres of depth per 100 px of the 1600 wide picture), polygons), farthest first
CLOUDS = {
  "blue": (30, .6, -.3, [(120,470),(185,436),(240,480),(330,540),(470,580),(560,620),(700,680),(690,740),(620,830),(520,930),(420,1010),(330,1110),(240,1190),(200,1140),(130,980),(58,850),(60,730),(85,600)]),
  "yellow": (24, -.5, -.6, [(800,1130),(812,1010),(860,980),(950,990),(1050,890),(1180,820),(1230,860),(1400,790),(1560,735),(1540,900),(1560,1090),(1440,1170),(1470,1330),(1530,1480),(1600,1595),(1440,1625),(1385,1560),(1270,1655),(1080,1665),(960,1620),(900,1540),(870,1380)]),
  "water": (27, 0, -.5, [(430,1010),(560,850),(660,730),(790,690),(900,760),(960,740),(1040,800),(960,920),(850,980),(800,1100),(700,1230),(560,1200),(470,1180)]),
  "lilac": (28, .3, 0, [(1530,900),(1560,800),(1660,750),(1740,780),(1700,825),(1620,855),(1590,940),(1595,1040),(1550,1040)]),
  "violet": (26, .4, .2, [(1338,180),(1360,80),(1420,22),(1480,20),(1540,60),(1570,180),(1645,180),(1650,235),(1590,310),(1520,350),(1490,430),(1400,400),(1365,300)]),
  "swirl": (29, .5, .2, [(1645,150),(1700,80),(1800,50),(1900,90),(1870,250),(1870,360),(1760,420),(1640,430),(1530,400),(1530,350),(1600,300),(1660,235),(1700,250),(1755,200),(1735,130)]),
  "green_top": (23, 0, .3, [(955,310),(1000,220),(1080,190),(1130,170),(1130,60),(1200,38),(1290,55),(1305,110),(1260,180),(1180,250),(1160,290),(1050,300)]),
  "sun": (27, 0, .3, [(775,90),(820,40),(900,18),(930,50),(890,100),(820,138)]),
  "gold": (22, .2, 0, [(235,505),(280,420),(350,350),(430,335),(485,370),(420,440),(370,520),(300,500)]),
  "plum": (20, .2, 0, [(380,525),(410,440),(470,390),(560,358),(612,390),(600,440),(520,495),(430,535)]),
  "spot": (25, 0, 0, [(213,640),(240,580),(310,540),(362,565),(340,625),(280,690),(225,695)]),
  "leaf": (18, .4, -.4, [(1198,865),(1240,700),(1330,580),(1400,500),(1490,470),(1520,560),(1660,560),(1620,700),(1530,785),(1350,850)]),
  "disc": (16, 0, 0, [(1478,470),(1530,412),(1600,412),(1655,470),(1632,530),(1560,535)]),
  "orange": (17, .2, -.3, [(878,440),(920,365),(990,325),(1035,355),(1020,400),(1000,450),(1022,500),(980,545),(920,530),(890,490)]),
  "ember": (18, 0, 0, [(880,610),(930,560),(1010,560),(1000,590),(930,655),(890,650)]),
  "lemon": (19, 0, 0, [(1150,380),(1190,300),(1240,335),(1245,385),(1180,398)]),
  "meadow": (19, .3, -.6, [(150,1470),(230,1340),(330,1285),(480,1240),(560,1230),(620,1215),(700,1285),(725,1380),(690,1490),(600,1450),(480,1420),(330,1480),(210,1520)]),
  "head": (15, .3, -.2, [(538,560),(600,480),(700,428),(800,436),(850,500),(820,540),(890,620),(920,660),(870,705),(760,690),(640,665),(570,625)]),
  "heart": (15, .4, -.5, [(1443,1200),(1480,1155),(1590,1165),(1588,940),(1618,850),(1700,822),(1782,850),(1800,940),(1890,985),(1955,1090),(1960,1190),(1925,1330),(1850,1440),(1775,1555),(1690,1590),(1590,1565),(1525,1480),(1520,1380),(1468,1330)]),
  "dash": (12, .6, 0, [(1445,1095),(1480,1055),(1650,985),(1740,970),(1765,1010),(1700,1052),(1500,1135),(1455,1125)]),
  "crescent": (20, -.4, -.2, [(185,215),(250,140),(350,90),(390,0),(520,0),(500,90),(440,180),(340,235),(240,255)]),
  "bloom": (14, .2, -.8, [(335,1640),(370,1540),(440,1475),(530,1490),(570,1560),(525,1660),(500,1760),(390,1790),(330,1740)]),
  "rose": (16, .2, -.8, [(1235,1650),(1290,1570),(1365,1555),(1435,1620),(1435,1765),(1335,1795),(1245,1730)]),
}
# name: (kind, metres away at the first and the last point, half width in scan px, points)
LINES = {
  "boat": ("red", 11, 17, 34, [(552,515),(490,590),(445,690),(415,820),(412,920),(430,1030),(460,1150),(500,1270),(560,1370),(640,1470),(720,1540),(790,1585),(880,1600),(970,1590),(1080,1550),(1200,1480),(1300,1370),(1370,1230),(1405,1100),(1412,1040)]),
  "ridge1": ("red", 25, 19, 36, [(8,520),(15,400),(50,330),(110,290),(190,265),(270,265),(350,290),(430,310),(500,335),(580,372),(650,412),(700,445)]),
  "ridge2": ("red", 19, 21, 40, [(850,500),(920,555),(990,540),(1050,490),(1110,440),(1180,408),(1250,415),(1335,465)]),
  "ridge3": ("red", 20, 26, 38, [(1505,500),(1560,545),(1620,550),(1680,510),(1730,472),(1790,465),(1835,495),(1890,535),(1950,575),(1985,660),(1996,740)]),
  "oar1": ("black", 13, 4.6, 40, [(745,655),(640,765),(560,845),(420,965),(330,1040),(230,1140),(120,1230),(0,1350)]),
  "oar2": ("black", 13, 4.5, 58, [(775,740),(600,885),(500,1000),(440,1065),(340,1180),(260,1270),(130,1390),(0,1500)]),
  "oar3": ("black", 13.5, 4.4, 58, [(915,770),(800,880),(700,960),(590,1080),(480,1195),(370,1310),(250,1430),(0,1680)]),
  "oar4": ("black", 13.5, 4.3, 60, [(985,730),(900,850),(840,935),(700,1090),(600,1215),(520,1320),(420,1450),(330,1560),(150,1800)]),
  "oar5": ("black", 14, 4.8, 44, [(1065,760),(960,930),(880,1070),(790,1240),(700,1430),(640,1580),(600,1690),(565,1806)]),
  "oar6": ("black", 14, 4.6, 50, [(1090,750),(1040,850),(1000,930),(950,1040),(900,1150),(840,1330),(780,1470),(745,1600),(705,1806)]),
  "hook": ("black", 8, 6.2, 36, [(1390,390),(1380,320),(1395,275),(1430,258),(1470,290),(1495,370),(1520,450),(1510,580),(1460,700),(1380,800),(1300,880),(1245,905)]),
  "whip": ("black", 12, 7, 30, [(930,660),(1050,590),(1180,520),(1330,472),(1440,457),(1492,485),(1480,530),(1420,570),(1330,600),(1205,660)]),
  "loop": ("black", 9, 7.5, 30, [(732,520),(740,420),(800,370),(880,330),(915,352),(1000,312),(1110,290),(1175,290),(1165,340),(1120,375),(1040,398),(985,390)]),
  "loop2": ("black", 8, 8, 24, [(1045,375),(1038,330),(1050,290),(1080,250)]),
  "curl": ("black", 9.5, 10, 32, [(1030,285),(1090,222),(1180,192),(1260,195),(1292,230),(1270,285),(1215,305)]),
  "stem": ("black", 9, 11, 34, [(850,670),(880,590),(940,510),(1010,440),(1075,395)]),
  "hand": ("black", 10, 11, 0, [(440,120),(540,0),(650,0),(770,60),(770,150),(890,200),(880,260),(720,260),(660,310),(600,270),(500,360),(495,240),(440,180)]),
  "marks": ("black", 11, 12, 0, [(900,130),(960,20),(1080,30),(1290,-10),(1290,20),(1130,90),(1145,190),(1060,240),(980,250),(930,270),(900,190)]),
  "mass": ("black", 17, 18, 0, [(-5,-5),(420,-5),(380,90),(260,130),(190,210),(200,250),(60,290),(-5,270)]),
}

def rowing(p, look=False):
    q = Painting("murnau", "rowing.jpg", crop=CUT, hor=723, hw=1.74); q.build += "/rowing"; os.makedirs(q.build, exist_ok=True); lab = lab_of(cv2.GaussianBlur(q.small, (0, 0), 1.2)); L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    names = list(CLOUDS)+list(LINES); num = {n: i+2 for i, n in enumerate(names)}
    # the clouds: polygons, then their borders fall into place by colour
    order = list(CLOUDS); q.cls[:] = 1
    for n in order: q.poly(num[n], to(CLOUDS[n][3]).round())
    # the lines: dark or red paint inside a corridor along each one
    lines = np.zeros((q.H, q.W), np.uint8); along = {}
    for n, (kind, z0, z1, half, pts) in LINES.items():
        m = np.zeros((q.H, q.W), np.uint8); P = to(pts)
        if half: cv2.polylines(m, [P.round().astype(np.int32)], False, 1, int(half*1.6))
        else: cv2.fillPoly(m, [P.round().astype(np.int32)], 1)
        paint = (L < 34) & (np.hypot(a, b) < 26) if kind == "black" else ((a > 9) & (a > b*.55) & (L < 72)) | (L < 28) & (a > 6)
        m = cv2.morphologyEx((m & paint).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); c, lb, stats, _ = cv2.connectedComponentsWithStats(m); keep = np.isin(lb, [i for i in range(1, c) if stats[i, 4] > 160]); lines[keep] = num[n]; along[num[n]] = P
    full = q.cls.copy(); thick = cv2.dilate((lines > 0).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    clean = copy.copy(q); clean.cls = full; clean.big = q.big.copy(); clean.patched = q.patched.copy(); clean.build = q.build+"/clean"; os.makedirs(clean.build, exist_ok=True)
    @functools.lru_cache(1)
    def healed():
        f = f"{q.build}/healed.npy"; key = hashlib.md5(thick.tobytes()+full.tobytes()+q.big[::9, ::9].tobytes()).hexdigest()
        if os.path.exists(f) and open(f+".key").read() == key: clean.big = np.load(f); clean.refresh(); return
        clean.heal(thick, patch=22, tries=120, reach=170); np.save(f, clean.big); open(f+".key", "w").write(key)
    q.cls = np.where(lines > 0, lines, 1).astype(np.uint8); q.show_labels("lines.png"); q.save("clouds.png", cv2.addWeighted(q.small, .5, cv2.applyColorMap((full.astype(int)*83 % 256).astype(np.uint8), cv2.COLORMAP_HSV), .5, 0))
    if look: return
    healed(); clean._key = None
    k = np.ones((13, 13), np.uint8); m = np.where(cv2.erode(full, k) == cv2.dilate(full, k), full, 0).astype(np.int32); cv2.watershed(cv2.bilateralFilter(clean.small, 7, 30, 5), m)      # borders of the clouds
    bad = (m <= 0).astype(np.uint8); _, lb = cv2.distanceTransformWithLabels(bad, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(bad == 0); lut = np.zeros(lb.max()+1, np.uint8); lut[lb[ys, xs]] = m[ys, xs]; clean.cls = lut[lb]; clean.show_labels("clouds.png")
    # strokes: the clouds and the ground from the healed picture, the lines from the real one
    cl = clean.find_strokes(layers=((40, 220, 66, 70, 24), (21, 170, 38, 40, 14)), thin_top=1., size=1.); ln = q.find_strokes(layers=((22, 170, 46, 40, 22), (12, 110, 26, 26, 14)), thin_top=.9, size=1.); ln = ln[ln[:, 5] > 1]; far = 300.; rows, forms = [], []
    def depth(f, x, y):
        n = names[f-2]
        if n in CLOUDS: z0, sx, sy, pts = CLOUDS[n]; c = to(pts).mean(0); return np.clip(z0+sx*(x-c[0])/100+sy*(y-c[1])/100, z0*.6, z0*1.5)
        _, z0, z1, half, _ = LINES[n]; P = along[f]
        if not half: return z0+(z1-z0)*np.clip((x-P[:, 0].min())/np.ptp(P[:, 0]), 0, 1)
        seg = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.linspace(0, 1, 200); X, Y = np.interp(t*seg[-1], seg, P[:, 0]), np.interp(t*seg[-1], seg, P[:, 1]); i = np.argmin((np.asarray(x)[..., None]-X)**2+(np.asarray(y)[..., None]-Y)**2, -1); return z0+(z1-z0)*t[i]
    for src, st in ((0, cl), (1, ln)):
        for x, y, ang, l, w, k2, layer in st:
            k2 = int(k2); hx, hy = np.cos(ang)*l/2, np.sin(ang)*l/2
            if k2 == 1: z = za = zb = far
            else: z, za, zb = [float(depth(k2, np.float64(x+s*hx), np.float64(y+s*hy))) for s in (0, -1, 1)]
            rows.append([k2-1, src, int(layer), round(float(x), 1), round(float(y), 1), int((ang % np.pi)*1000), round(float(l), 1), round(float(w), 1), int(z*100), int((zb-za)*100 if ang % np.pi == ang else (za-zb)*100)])
    for i, n in enumerate(names):
        g = [r for r in rows if r[0] == i+1]; assert g, n; x, y, z = [float(np.mean([r[j] for r in g])) for j in (3, 4, 8)]; forms.append(dict(name=n, kind="cloud" if n in CLOUDS else LINES[n][0], x=round(x, 1), y=round(y, 1), z=round(z/100, 2), n=len(g)))
    print("forms", [(f["name"], f["n"], f["z"]) for f in forms], "strokes", len(rows)); np.round(np.array(rows, float)*[1, 1, 1, 10, 10, 1, 10, 10, 1, 1]).astype("<i2").tofile(f"{q.web}/forms.bin")
    w = 1600; pic = np.vstack([cv2.resize(clean.big, (w, q.H), interpolation=cv2.INTER_AREA), cv2.resize(q.big, (w, q.H), interpolation=cv2.INTER_AREA)]); cv2.imwrite(f"{q.web}/rowing.jpg", pic, [cv2.IMWRITE_JPEG_QUALITY, 80])
    # library strokes of 1912
    c = q.candidates(n=90000, min_len=44, max_len=170, max_wid=40, aspect=(1.8, 10), coherence=.22, thr=10.); LL, A, B, C = c["L"], c["a"], c["b"], np.hypot(c["a"], c["b"]); hue = np.degrees(np.arctan2(B, A)) % 360; lined = c["kind"] > 1
    q.library({"r_black": (lined & (LL < 24) & (C < 14), 30), "r_red": ((LL < 58) & (C > 26) & ((hue > 335) | (hue < 40)), 18), "r_pale": ((LL > 72) & (C < 20), 36), "r_grey": ((LL > 50) & (LL < 74) & (C < 14), 14), "r_yellow": ((LL > 64) & (C > 40) & (hue > 66) & (hue < 98), 22), "r_blue": ((LL > 38) & (LL < 74) & (C > 16) & (hue > 225) & (hue < 292), 24),
      "r_navy": ((LL < 40) & (C > 18) & (hue > 240) & (hue < 312), 12), "r_green": ((LL > 30) & (LL < 72) & (C > 12) & (hue > 98) & (hue < 195), 24), "r_pink": ((LL > 46) & (LL < 78) & (C > 12) & ((hue > 325) | (hue < 45)), 18), "r_violet": ((LL > 36) & (LL < 72) & (C > 12) & (hue > 288) & (hue < 336), 12)}, cell=(256, 88), cols=12, calm=("none",), apart=16)
    ground(q, clean)
    return dict(library=q, forms=forms, F=q.F, hor=q.hor, H=q.H)

def ground(q, clean):
    """sky2.png: the bare, tinted canvas of 1912 carried on all round, above and below, with a soft cloud of colour here and there. Top half: colour. Bottom half: which way the strokes run."""
    W, H = 1024, 512; az, el = np.meshgrid(np.radians((np.arange(W)+.5)/W*360-180), np.radians(90-(np.arange(H)+.5)/H*180)); D = np.stack([np.cos(el)*np.sin(az), np.sin(el), np.cos(el)*np.cos(az)], -1); r = np.random.default_rng(5)
    warp = np.stack([q.noise3(D, 1.4, i) for i in range(3)], -1); P = D+.45*warp; n = [q.noise3(P, f, 20+i) for i, f in enumerate((1.7, 1.7, 2.6, 2.6, 6.))]; n = [k/k.std() for k in n]
    pale = np.array([[206, 222, 224], [214, 216, 204], [214, 206, 212], [196, 214, 206], [216, 230, 236]], float); w = np.stack([np.exp(1.2*k) for k in n], -1); w /= w.sum(-1, keepdims=True); col = w@pale*(1+.04*n[4][..., None])     # BGR: cream, mint, lilac, sea green, primed canvas
    W3 = D+.10*np.stack([q.noise3(D, 4., 60+i) for i in range(3)], -1)+.035*np.stack([q.noise3(D, 11., 70+i) for i in range(3)], -1); W3 /= np.linalg.norm(W3, axis=-1, keepdims=True); tints = [(196, 146, 92), (72, 198, 240), (150, 128, 196), (104, 150, 104), (176, 120, 136), (60, 176, 236), (170, 176, 150), (120, 110, 200)]; placed = []; t = 0
    for _ in range(6000):
        if len(placed) == 38: break
        s = r.uniform(-1, .98); a = r.uniform(-np.pi, np.pi); e = np.arcsin(s); R = r.choice([.1, .17, .26, .36], p=[.25, .3, .28, .17]); o = np.array([np.cos(e)*np.sin(a), s, np.cos(e)*np.cos(a)])
        if (abs(a) < .62+R and abs(e) < .55+R) or any(np.arccos(np.clip(o@m, -1, 1)) < (R+k)*.82 for m, k in placed): continue
        placed.append((o, R)); u = np.cross(o, r.normal(size=3)); u /= np.linalg.norm(u); v = np.cross(o, u); d = np.sqrt(((W3@u)/1.5)**2+((W3@v)*1.15)**2)/R; m = (smooth(1.12, .72, d)*(W3@o > .3)*r.uniform(.72, .97))[..., None]; c = np.array(tints[t % len(tints)], float); t += 1; col = col*(1-m)+(c*(1+.12*n[4][..., None])+18*np.clip(d, 0, 1)[..., None])*m
    # round the picture its own colours run on for a while, so that it has no edge
    with np.errstate(all="ignore"): U, V = 800+D[..., 0]/D[..., 2]*q.F, q.hor-D[..., 1]/D[..., 2]*q.F
    ins = (D[..., 2] > .1) & (U > 0) & (U < 1599) & (V > 0) & (V < q.H-1); ui, vi = np.clip(np.nan_to_num(U), 0, 1599).astype(np.float32), np.clip(np.nan_to_num(V), 0, q.H-1).astype(np.float32); soft = cv2.GaussianBlur(clean.small, (0, 0), 16); mine = cv2.remap(soft, ui, vi, cv2.INTER_LINEAR).astype(float)
    dist, lb = cv2.distanceTransformWithLabels((~ins).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(ins); ed = np.zeros((lb.max()+1, 3)); ed[lb[ys, xs]] = mine[ys, xs]; near = np.stack([gaussian_filter(ed[lb][..., k], 5) for k in range(3)], -1); w = np.exp(-(np.maximum(dist+5*n[4], 0)/30.)**1.6)[..., None]; col = np.where(ins[..., None], mine, near*w+col*(1-w))
    f = gaussian_filter(n[0]+.6*n[2], 5); gy, gx = np.gradient(f); th = np.arctan2(-gy, gx)+np.pi/2; half = lambda a: cv2.resize(a, (W//2, H//2), interpolation=cv2.INTER_AREA); cv2.imwrite(f"{q.web}/sky2.png", np.vstack([half(np.clip(col, 0, 255).astype(np.uint8)), half(np.dstack([np.zeros((H, W), np.uint8), enc(np.sin(2*th), -1, 1), enc(np.cos(2*th), -1, 1)]))]))
if __name__ == "__main__": rowing(None, look=True)
