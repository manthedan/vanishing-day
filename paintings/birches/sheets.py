"""The painted sheets the wood is made of. Run after build.py has labelled the picture: python sheets.py [name ...]"""
import sys; want = sys.argv[1:]
from build import *
from quilt import quilt
S = p.big; K = S.shape[1]/1600; cls = cv2.resize(p.cls, (S.shape[1], S.shape[0]), interpolation=cv2.INTER_NEAREST); out = f"{p.build}/sheets"; os.makedirs(out, exist_ok=True)
def save(n, im): cv2.imwrite(f"{out}/{n}.png", im); print("sheet", n, im.shape, flush=True)
def todo(n): return not want or n in want
def erode(m, k=3): return cv2.erode(m.astype(np.uint8), np.ones((k, k), np.uint8)) > 0
def part(m, x0, y0, x1, y1): a, b, c, d = [int(v*K) for v in (y0, y1, x0, x1)]; return S[a:b, c:d], m[a:b, c:d]
kiss = cv2.imread(f"{p.dir}/source/kiss.jpg"); k2 = kiss.shape[1]/1467
def region(im, k, *polys): m = np.zeros(im.shape[:2], np.uint8); [cv2.fillPoly(m, [np.round(np.array(q, float)*k).astype(np.int32)], 1) for q in polys]; ys, xs = np.where(m); s = np.s_[ys.min():ys.max()+1, xs.min():xs.max()+1]; return im[s], m[s]
if todo("wall"): im, m = part(erode(cls == WALL), 60, 95, 1600, 372); save("wall", quilt(im, m, (512, 2048), (150, 84), 34, rows=lambda y: (y/512)*im.shape[0], spread=70, tries=400, wrap=(True, False)))
if todo("carpet"): im, m = part(erode(cls == GROUND) & ~cv2.resize(cv2.dilate(flowers.astype(np.uint8), np.ones((7, 7), np.uint8)), (S.shape[1], S.shape[0]), interpolation=cv2.INTER_NEAREST).astype(bool), 0, 640, 1600, 1600); save("carpet", quilt(im, m, (1024, 1024), (130, 170), 54, tries=300))
if todo("leaves"): im, m = part(np.ones_like(cls), 0, 0, 160, 175); im2, m2 = part(np.ones_like(cls), 160, 0, 460, 62); a = np.zeros((im.shape[0]+im2.shape[0], max(im.shape[1], im2.shape[1]), 3), np.uint8); mm = np.zeros(a.shape[:2], np.uint8); a[:im.shape[0], :im.shape[1]] = im; mm[:im.shape[0], :im.shape[1]] = 1; a[im.shape[0]:, :im2.shape[1]] = im2; mm[im.shape[0]:, :im2.shape[1]] = 1; save("leaves", quilt(a, mm, (1024, 1024), (110, 110), 40, tries=300))
if todo("boughs"): im, m = part(erode(cv2.morphologyEx((cls == DARK).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)) > 0, 5), 280, 0, 1440, 230); save("boughs", quilt(im, m, (1024, 1024), (100, 140), 40, tries=300))
if todo("dust"): im, m = region(kiss, k2, [(5,5),(385,5),(385,980),(200,1080),(5,1100)], [(1130,400),(1460,300),(1460,1300),(1215,1400),(1215,1100),(1130,950)]); save("dust", quilt(im, m, (1024, 1024), (240, 240), 80, tries=300))
if todo("robe"): im, m = region(kiss, k2, [(455,195),(690,200),(700,300),(690,400),(680,570),(590,560),(520,520),(425,505)], [(410,620),(480,620),(520,700),(500,880),(560,895),(700,890),(705,1070),(690,1205),(490,1150),(450,1000),(420,850)], [(610,590),(690,600),(705,860),(625,870),(615,800),(610,690)]); save("robe", quilt(im, m, (1024, 1024), (190, 190), 46, tries=500, soft=.8))
if todo("meadow"): im, m = region(kiss, k2, [(5,1160),(200,1120),(400,1080),(450,1170),(500,1215),(610,1235),(720,1240),(720,1490),(5,1490)]); save("meadow", quilt(im, m, (1024, 1024), (200, 200), 64, tries=400))

sto = cv2.imread(f"{p.dir}/source/stoclet4.jpg"); k3 = sto.shape[1]/791
if todo("ochre"): im, m = region(sto, k3, [(700,1285),(785,1280),(785,1395),(735,1425),(705,1480),(700,1400)], [(560,1405),(690,1385),(690,1420),(660,1435),(560,1425)], [(8,1284),(130,1277),(130,1312),(8,1308)], [(700,1300),(560,1395),(690,1395)], [(322,1000),(300,1060),(310,1140),(335,1120),(420,1060),(430,980),(445,900),(415,870),(445,800),(420,790),(400,960),(330,960)]); im = im.copy(); l = lab_of(cv2.GaussianBlur(im, (0, 0), 2)); m = m & (l[..., 2] > 24) & (l[..., 0] > 45) & (np.abs(l[..., 1]) < 9); m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); save("ochre", quilt(im, m, (2048, 512), (110, 110), 34, tries=400))
if todo("stem"):
    E = np.array([(700,364,434),(740,366,430),(800,362,428),(840,345,430),(880,318,458),(920,315,456),(960,316,436),(1000,316,432),(1050,318,442),(1080,322,474),(1120,322,470),(1160,322,460),(1200,321,455),(1260,323,457),(1300,323,460),(1340,325,462),(1400,327,467),(1456,330,470)], float); y = np.linspace(700, 1456, 2048); l, r = np.interp(y, E[:, 0], E[:, 1]), np.interp(y, E[:, 0], E[:, 2]); a = np.radians(np.linspace(-80, 80, 512))
    X = ((l+r)/2)[:, None]+((r-l)/2-1)[:, None]*np.sin(a)[None]; save("stem", cv2.remap(sto, (X*k3).astype(np.float32), np.repeat((y*k3)[:, None], 512, 1).astype(np.float32), cv2.INTER_LINEAR))
