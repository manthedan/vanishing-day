"""Murnau, Village Street (1908), and the Improvisation 26 (Rowing) (1912) it lets go into. Run: $PY paintings/murnau/build.py [look]   ("look": only the labels)"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
from rowing import rowing                                                      # the second picture lives in rowing.py
LOOK = "look" in sys.argv
p = Painting("murnau", "street.jpg", crop=[(60, 54), (3165, 60), (3163, 2200), (53, 2201)], hor=700, hw=2.4)

# ---------- what is what ----------
STREET, HILL, LEFT, PINK, TREE, YARD, WHITE, RED, NAVY, BUSH, TOWER, SIDE, FAR, FARPINK, WOOD, CART, INN, RIGHT, POST = 3, *range(6, 24)
p.cls[:] = 1
p.poly(STREET, [(0,1110),(0,880),(130,900),(300,900),(480,850),(560,840),(700,800),(770,800),(1000,795),(1140,810),(1230,810),(1445,810),(1535,790),(1545,870),(1600,870),(1600,1110)])
p.poly(HILL, [(425,500),(470,500),(500,478),(560,468),(605,468),(625,495),(660,502),(720,510),(765,500),(775,482),(815,480),(822,505),(850,508),(855,530),(880,528),(905,538),(960,542),(1000,512),(1015,500),(1035,508),(1060,548),(1115,548),(1122,600),(1124,760),(1040,812),(1000,802),(880,802),(740,802),(600,600),(500,560)])
p.poly(WOOD, [(960,690),(975,665),(1000,650),(1005,635),(1040,630),(1060,590),(1085,590),(1118,560),(1122,640),(1126,755),(1100,758),(1040,764),(1010,748),(990,735),(965,705)])
p.poly(FARPINK, [(750,645),(765,645),(785,658),(800,640),(835,645),(848,678),(895,673),(942,688),(942,706),(850,706),(755,699)])
p.poly(FAR, [(768,703),(825,698),(835,712),(855,702),(945,702),(955,720),(985,740),(1015,770),(1012,785),(1002,800),(945,800),(830,798),(770,803)])
p.poly(SIDE, [(704,602),(748,600),(752,650),(755,700),(770,702),(774,802),(745,804),(720,800),(700,795),(698,690)])
p.poly(TOWER, [(585,573),(625,570),(720,570),(748,592),(746,602),(706,604),(702,695),(665,692),(660,652),(645,648),(610,604)])
p.poly(NAVY, [(470,610),(500,612),(645,652),(662,655),(665,690),(700,695),(700,795),(690,808),(620,826),(560,846),(500,868),(480,760),(500,690),(480,650)])
p.poly(WHITE, [(330,550),(345,530),(370,515),(388,520),(400,550),(430,590),(465,620),(470,640),(485,640),(490,755),(488,830),(460,880),(410,880),(370,905),(310,875),(300,770),(310,680),(310,640),(335,620),(345,590)])
p.poly(RED, [(383,497),(430,522),(560,560),(597,583),(645,648),(640,653),(480,611),(455,580),(428,545)])
p.poly(BUSH, [(345,650),(440,650),(480,660),(490,690),(508,720),(495,740),(460,755),(420,762),(385,750),(370,720),(350,700)])
p.poly(PINK, [(62,180),(85,155),(90,130),(75,118),(45,80),(100,72),(200,76),(270,72),(285,82),(298,140),(312,210),(313,320),(330,385),(345,400),(390,470),(420,497),(383,497),(388,520),(370,515),(345,530),(330,550),(310,500),(290,470),(230,450),(185,450),(140,465),(110,470),(115,490),(100,500),(95,548),(62,548)])
p.poly(YARD, [(130,905),(128,870),(135,820),(150,790),(165,740),(230,720),(270,690),(290,660),(302,655),(300,700),(305,770),(302,850),(308,900),(290,940),(250,945),(180,940)])
p.poly(TREE, [(100,500),(115,490),(110,470),(140,465),(185,450),(230,450),(290,470),(310,500),(308,530),(345,580),(335,610),(310,640),(290,660),(265,690),(240,715),(200,735),(165,740),(150,700),(100,690),(95,640),(100,600)])
p.poly(POST, [(28,548),(95,548),(100,690),(140,690),(145,740),(170,740),(155,790),(135,860),(125,950),(95,960),(60,990),(50,940),(52,750),(35,690),(28,600)])
p.poly(LEFT, [(0,83),(30,100),(62,115),(85,130),(80,148),(66,165),(62,180),(60,300),(66,500),(52,540),(28,548),(35,690),(48,740),(50,900),(55,950),(45,985),(30,1060),(25,1110),(0,1110)])
p.poly(INN, [(1112,532),(1180,503),(1300,450),(1390,403),(1450,366),(1500,358),(1503,395),(1505,500),(1520,560),(1525,610),(1530,660),(1535,750),(1530,800),(1445,812),(1440,830),(1425,840),(1380,828),(1360,825),(1310,820),(1270,808),(1230,820),(1230,848),(1213,848),(1210,812),(1140,812),(1135,790),(1125,750),(1120,640),(1117,560)])
p.poly(RIGHT, [(1403,268),(1420,243),(1500,163),(1560,118),(1600,96),(1600,878),(1550,878),(1540,800),(1535,740),(1525,610),(1512,500),(1505,400),(1500,275),(1440,277),(1412,284)])
p.poly(CART, [(1000,760),(1040,758),(1060,752),(1100,752),(1120,765),(1135,800),(1140,850),(1120,865),(1100,880),(1040,882),(1010,875),(1018,830),(1000,790)])
def snap(p, band=7):
    """Let the borders between the labels fall into place on the nearest real edges."""
    k = np.ones((2*band+1,)*2, np.uint8); m = np.where(cv2.erode(p.cls, k) == cv2.dilate(p.cls, k), p.cls, 0).astype(np.int32)
    for v in np.unique(p.cls):
        if (m == v).sum() < 60: q = cv2.erode((p.cls == v).astype(np.uint8), np.ones((3, 3), np.uint8)); m[q > 0] = v      # thin things keep a core
    cv2.watershed(cv2.bilateralFilter(p.small, 7, 30, 5), m); lines = (m <= 0).astype(np.uint8); _, lb = cv2.distanceTransformWithLabels(lines, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(lines == 0); lut = np.zeros(lb.max()+1, np.uint8); lut[lb[ys, xs]] = m[ys, xs]; p.cls = lut[lb]
snap(p); p.show_labels()

# ---------- the lie of the land: the street runs downhill, and past it rises a hill. The same as in world.js ----------
TX, TZ = 4., 98.
def land(X, Z): t = np.clip((np.hypot(X-TX, np.minimum(Z-TZ, 0))-3)/55, 0, 1); return -2.5*smooth(12, 44, Z)+18.5*(1-.4*t*t*(3-2*t)-.6*t*(2-t))+7*smooth(38, 120, np.maximum(np.abs(X-6), -Z))
if LOOK: sys.exit()
st = p.find_strokes(size=.95); x, y, kind = st[:, 0], st[:, 1], st[:, 5].astype(int); dx, dy = p.ray(x, y); z = np.full(len(x), 200.)
ground = p.march(x, y, land, far=170.); S = {k: kind == k for k in range(1, 24)}
def plane(k, A, B, C): A, B, C = map(np.array, (A, B, C)); n = np.cross(B-A, C-A); m = S[k]; z[m] = np.dot(n, A-[0, p.eye, 0])/(n[0]*dx[m]+n[1]*dy[m]+n[2])
def bulge(k, z0, cx, cy, rx, ry, deep): m = S[k]; z[m] = z0-deep*np.sqrt(np.clip(1-((x[m]-cx)/rx)**2-((y[m]-cy)/ry)**2, 0, 1))
z[S[STREET]] = ground[S[STREET]]; m = S[HILL]; z[m] = np.where(ground[m] < 169, ground[m], 150)
z[S[LEFT]] = -3.1/dx[S[LEFT]]; plane(PINK, (-4.13, 0, 9), (-11.4, 0, 5.67), (-4.13, 5, 9)); m = S[PINK] & (x > 250); z[m] += (x[m]-250)/62*2.
bulge(TREE, 7.7, 225, 590, 130, 150, .8); z[S[POST]] = 6.4; z[S[YARD]] = 7.1; z[S[WHITE]] = 9.1; bulge(BUSH, 8.8, 425, 705, 85, 60, .6)
z[S[NAVY]] = 3.85/(.133-dx[S[NAVY]]); plane(RED, (-2.45, 2.45, 9), (-1.45, 2.3, 16.5), (-3.55, 3.55, 9.3)); z[S[RED]] = np.clip(z[S[RED]], 8.8, 17); z[S[TOWER]] = 17; z[S[SIDE]] = np.clip(3.01/(.083-dx[S[SIDE]]), 17, 26)
z[S[FAR]] = 42; z[S[FARPINK]] = 50; bulge(WOOD, 38, 1045, 680, 90, 100, 2.5); z[S[CART]] = 10; z[S[INN]] = 7.7/dx[S[INN]]; m = S[RIGHT]; z[m] = np.where(y[m] > 275-(x[m]-1505)*.74, 6.6, 5.8)/dx[m]
things = ~(S[1] | S[HILL] | S[STREET]); z[things] = np.minimum(z[things], ground[things]+.02)                                        # nothing stands below the ground
p.canvas(z)

# ---------- the library: Kandinsky's bricks of 1908, chosen by colour ----------
c = p.candidates(n=110000, min_len=30, max_len=150, max_wid=34, aspect=(1.7, 7), coherence=.28, thr=11.); k, L, a, b, C = c["kind"], c["L"], c["a"], c["b"], np.hypot(c["a"], c["b"]); sky = k == 1; low = k == STREET; hue = np.degrees(np.arctan2(b, a)) % 360
p.library({
  "sky_deep": (sky & (hue > 255) & (L < 36) & (C > 18), 24), "sky_blue": (sky & (hue > 235) & (L >= 36) & (L < 62), 26), "sky_green": (sky & (hue > 130) & (hue < 250) & (L < 50), 24),
  "sky_cloud": (sky & (hue > 70) & (hue < 115) & (L > 66), 28), "sky_pink": (sky & (hue > 15) & (hue < 72) & (L > 55), 18),
  "yellow": (~sky & (hue > 72) & (hue < 100) & (L > 58) & (C > 30), 30), "ochre": (~sky & (hue > 50) & (hue < 78) & (L > 35) & (L < 66) & (C > 24), 20), "pink": ((hue > 5) & (hue < 60) & (L > 42) & (L < 76) & (C > 12) & (C < 40) & ~sky, 22),
  "red": ((hue > 20) & (hue < 62) & (C > 44) & (L < 62) & ~sky, 18), "white": (~sky & (L > 74) & (C < 36), 24), "green": (~sky & (hue > 108) & (hue < 200) & (L < 62) & (C > 9), 22),
  "navy": (~sky & (hue > 225) & (hue < 315) & (L < 34), 22), "dark": ((L < 22) & (C < 14), 14)}, cell=(256, 88), cols=12, calm=("none",), apart=16)

# ---------- the picture from 1912 ----------
extra = rowing(p, look=False)
q = extra["library"]                                                          # put its strokes under the others in one sheet
h0 = p.atlas_img.shape[0]; p.atlas_img = np.vstack([p.atlas_img, q.atlas_img]); n0 = len(p.atlas["strokes"])
p.atlas["strokes"] += [[s[0], s[1]+h0, *s[2:]] for s in q.atlas["strokes"]]; p.atlas["ranges"].update({k: [v[0]+n0, v[1]] for k, v in q.atlas["ranges"].items()}); p.atlas["size"][1] += q.atlas["size"][1]; print("library", len(p.atlas["strokes"]), p.atlas["size"])

# ---------- the sky of 1908, carried on all round: heaped yellow and pink clouds with dark rims, on ultramarine and sea green ----------
@functools.lru_cache(1)
def heavens(): return heaven_(*p.sky_dirs())
def heaven(AZ, EL): return heavens()
def heaven_(AZ, EL):
    D = np.stack([np.cos(EL)*np.sin(AZ), np.sin(EL), np.cos(EL)*np.cos(AZ)], -1); r = np.random.default_rng(12); W3 = D+.05*np.stack([p.noise3(D, 5., 60+i) for i in range(3)], -1)+.022*np.stack([p.noise3(D, 13., 70+i) for i in range(3)], -1); W3 /= np.linalg.norm(W3, axis=-1, keepdims=True); rgb = lambda *c: np.array(c[::-1], float)
    n = [p.noise3(D+.3*np.stack([p.noise3(D, 2., 80+i) for i in range(3)], -1), f, 90+i) for i, f in enumerate((2.2, 3.1, 7., 4.))]; n = [k/k.std() for k in n]; e = np.degrees(EL)
    blues = np.stack([rgb(36, 42, 104), rgb(48, 78, 150), rgb(58, 122, 142), rgb(88, 116, 190), rgb(70, 128, 118)]); w = np.stack([np.exp(1.5*n[0]+.02*(e-20)), np.exp(1.5*n[1]), np.exp(-1.5*n[0]-.012*(e-20)), np.exp(1.5*n[3]-.03*(e-14)), np.exp(-1.5*n[1]-.02*e-.3)], -1); w /= w.sum(-1, keepdims=True); c = (w**1.6/(w**1.6).sum(-1, keepdims=True))@blues*(1+.09*n[2][..., None])
    lights = [rgb(244, 224, 128), rgb(246, 232, 186), rgb(236, 176, 160), rgb(226, 206, 92), rgb(190, 200, 120), rgb(240, 206, 170)]; best = np.full(AZ.shape, 9.); col = np.zeros_like(c); placed = []
    for _ in range(4000):                                                       # each cloud is a heap of round lobes, none in the painter's own piece of sky
        if len(placed) == 26: break
        az, el = r.uniform(-np.pi, np.pi), np.arcsin(r.uniform(.06, .97)); size = r.choice([.1, .19, .3], p=[.3, .4, .3]); q = np.array([np.cos(el)*np.sin(az), np.sin(el), np.cos(el)*np.cos(az)])
        if (abs(az) < .75+size and el < .62+size) or any(np.arccos(np.clip(q@o, -1, 1)) < (size+t)*1.25 for o, t in placed): continue
        placed.append((q, size)); east = np.array([np.cos(az), 0, -np.sin(az)]); north = np.cross(q, east); north *= np.sign(north[1]+1e-9)
        for i in range(3 if size < .15 else 7 if size < .25 else 12):
            a, h, R = r.normal(0, .6)*size, abs(r.normal(0, .42))*size, size*r.uniform(.26, .5); o = q+east*a+north*h; o /= np.linalg.norm(o); d = np.sqrt(((W3-o)@east/1.25)**2+((W3-o)@north)**2)/R; m = (d < best)&(((W3@o)) > .5); best = np.where(m, d, best); shade = 1-.16*np.clip(-((W3-o)@north)/R, 0, 1); col[m] = (lights[r.integers(len(lights))]*shade[..., None])[m]
    body = smooth(1.02, .92, best)[..., None]; rim = (smooth(1.25, 1.05, best)*(n[3] > -.6))[..., None]*.75; c = c*(1-rim)+rgb(44, 38, 62)*rim; f = gaussian_filter(np.clip(best, 0, 1.6), 3); gy, gx = np.gradient(f); gx = gx/np.maximum(np.cos(EL), .25); mag = np.hypot(gx, gy); follow = smooth(.004, .02, mag); th = np.arctan2(-gy, gx)+np.pi/2; flat = .45+.5*n[2]*.5
    c2, s2 = np.cos(2*th)*follow+np.cos(2*flat)*(1-follow), np.sin(2*th)*follow+np.sin(2*flat)*(1-follow); return c*(1-body)+col*body, .5*np.arctan2(s2, c2)
# the rim of the board is dark: what runs on outwards is the colour a little further in, and it ends in tatters
rim_, m = p.small, 30; t = rim_.copy(); t[:, :m] = t[:, 2*m-1:m-1:-1]; t[:, -m:] = t[:, -m-1:-2*m-1:-1]; t[:m] = t[2*m-1:m-1:-1]; p.small = t; az_, el_ = p.sky_dirs(); d_ = np.stack([np.cos(el_)*np.sin(az_), np.sin(el_), np.cos(el_)*np.cos(az_)], -1); tatter = p.noise3(d_, 9., 140); tatter = np.clip(15+8*tatter/tatter.std(), 4, 34)
p.sky(tone=((-6, .5), (4, .55), (14, .62), (30, .42), (60, .24), (90, .1)), wobble=((-6, .2), (5, .36), (25, .42), (60, .32), (90, .2)), scale=1.5, warp=.5, colour=lambda a, e: heaven(a, e)[0], angle=lambda a, e: heaven(a, e)[1], hold=tatter); p.small = rim_

# ---------- the ground from above. Red: what lies there (classes, times 16). Green, blue: which way the strokes run ----------
YELLOW, ROSE, SHADOW, PALE, MEADOW, GREEN, OCHRE, VIOLET, LINE, BLUE, REDDISH = range(11); g = Map(-60, -42, 150); X, Z = g.X, g.Z; Y = land(X, Z); D3 = np.stack([X/30, np.zeros_like(X), Z/30], -1); wob = lambda f, k: (lambda q: q/q.std())(p.noise3(D3, f, 200+k))
ROAD = [(1.5, -32), (1.5, -18), (1.4, -6), (1.4, 4), (1.6, 10), (2.4, 17), (3.6, 24), (7.5, 29.5), (14, 33), (19, 40), (20, 50), (16, 60), (15, 70), (12, 80), (7, 90), (4, 99)]; sd, tx, tz = g.line(ROAD, 0.); wide = np.interp(Z, (20, 30, 60, 98), (4.6, 1.9, 1.35, 1.))+.22*wob(9., 1)
# fields: strips and patches with dark lines between
a = .5*wob(.8, 2); u, v = X*np.cos(.5+a*.3)+Z*np.sin(.5+a*.3), -X*np.sin(.5+a*.3)+Z*np.cos(.5+a*.3); cu, cv = np.floor(u/17+.35*wob(1.2, 3)), np.floor(v/9+.3*wob(1.1, 4)); h = np.modf(np.abs(np.sin(cu*127.1+cv*311.7)*43758.5453))[0]; cl = np.select([h < .30, h < .52, h < .66, h < .76, h < .86, h < .93], [MEADOW, GREEN, YELLOW, OCHRE, BLUE, VIOLET], REDDISH)
idc = (cu*31+cv).astype(np.float32); border = cv2.dilate((cv2.morphologyEx(idc, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) != 0).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; cl[border & (wob(3., 5) > .1)] = LINE; th = .5+a*.3+np.where(h*7 % 1 < .5, 0, 1.2); dirx, dirz = np.cos(th), np.sin(th)
village = (Z < 31) & (X > -16) & (X < 20); cl[village] = np.where(wob(2.5, 6) > .4, OCHRE, np.where(wob(3.5, 7) > .3, GREEN, MEADOW))[village]
verge = np.abs(sd) < wide+.55; cl[verge & (Z > 27)] = np.where(wob(8., 8) > .2, LINE, GREEN)[verge & (Z > 27)]
on = np.abs(sd) < wide; street = (Z < 27) & (X > -3.3+.13*np.maximum(Z-9, 0)) & (X < np.where(Z < 10.2, 6.8, 7.9)); on |= street
cl[on] = YELLOW; cl[on & (wob(7., 9) > 1.1)] = PALE; cl[on & (Z > 27) & (wob(5., 10) > .7)] = ROSE; cl[on & (Z > 55) & (wob(4., 14) > .9)] = BLUE
k = X-(3.1+.45*wob(4., 11)); cl[street & (k > 0)] = ROSE; cl[street & (np.abs(k) < .3) & (wob(11., 12) > -.4)] = PALE; cl[street & (X < -1.4+1.1*wob(1.9, 13)+1.2*np.sin(Z*.55))] = SHADOW; cl[street & (Z > 17) & (X < 2.4)] = SHADOW
dirx[on | verge], dirz[on | verge] = tx[on | verge], tz[on | verge]
# where the painter saw the ground, his own colours decide
x2, y2 = p.px(X, Y, np.maximum(Z, .1)); see = (Z > 3.3) & (Z < 19) & (x2 > 1) & (x2 < 1598) & (y2 > 1) & (y2 < p.H-2); xi, yi = np.clip(x2, 0, 1599).astype(int), np.clip(y2, 0, p.H-1).astype(int); see &= p.cls[yi, xi] == STREET; soft = lab_of(cv2.GaussianBlur(p.small, (0, 0), 5))[yi, xi]
ref = {YELLOW: (74, 2, 42), ROSE: (58, 24, 14), SHADOW: (18, 6, -18), PALE: (84, 2, 16), GREEN: (34, -12, 6), OCHRE: (56, 10, 36), VIOLET: (40, 10, 4), LINE: (14, 4, 2), REDDISH: (44, 34, 22)}; keys = np.array(list(ref)); near = keys[np.argmin(((soft[..., None, :]-np.array(list(ref.values()), float))**2).sum(-1), -1)]; cl = np.where(see, near, cl)
g.write(p, [(cl*16+np.clip(np.round(np.abs(sd)*4), 0, 15))/255., np.sin(2*np.arctan2(dirz, dirx))*.5+.5, np.cos(2*np.arctan2(dirz, dirx))*.5+.5])
cv2.imwrite(f"{p.web}/small.jpg", cv2.resize(p.small, (480, round(480*p.H/p.W)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 90])     # for the colours of the invented bricks
p.export(scene=dict(forms=extra["forms"], F2=extra["F"], HOR2=extra["hor"], H2=extra["H"]), quality=86, atlas_quality=82)
