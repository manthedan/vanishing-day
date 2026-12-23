"""The surprise: the sunset of The Fighting Temeraire (Turner, 1839), taken apart into strokes that stand over the river as seen from the end of the jetty.  Writes temeraire.jpg, temeraire.png and dusk.png.

Picture coordinates: 1600 wide, horizon at row 885. Seen from 2.7 m above the water with a focal length of 1024, so the picture is 76 degrees wide. Groups: 0 sky, 1 water, 2 the ship and the tug, 3 their reflections, 4 things that stand still in the water.
"""
import sys, os, shutil; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
HOR, SUNWARD, EYE = 885, -1.745, 2.7
p = Painting("train", "temeraire.jpg", crop=(.004, .004, .994, .996), hor=HOR, hw=2.5, eye=EYE); web = p.web; p.web = f"{p.build}/tem"; os.makedirs(p.web, exist_ok=True); F = p.F; print("F", F, p.W, p.H)
mask = lambda *polys: functools.reduce(np.maximum, [cv2.fillPoly(np.zeros((p.H, p.W), np.uint8), [np.array(a, np.int32)], 1) for a in polys])
ship = mask([(228,935),(236,725),(268,712),(276,640),(214,612),(214,592),(280,572),(300,556),(228,556),(228,540),(290,520),(282,505),(318,500),(316,372),(334,340),(338,238),(350,238),(358,345),(374,330),(376,270),(388,270),(396,480),(470,505),(470,522),(410,545),(410,590),(445,600),(440,700),(500,735),(498,830),(470,850),(430,870),(420,930),(330,945)])
tug = mask([(415,870),(450,840),(500,838),(518,800),(515,700),(436,730),(424,700),(440,600),(380,560),(380,500),(430,470),(470,530),(515,560),(512,490),(490,480),(515,440),(530,470),(534,580),(580,610),(606,690),(612,660),(640,665),(668,720),(672,840),(705,855),(728,870),(735,935),(650,945),(560,955),(500,950),(470,935),(420,920)])
mirror = mask([(224,930),(420,925),(470,935),(560,950),(650,940),(740,925),(770,935),(700,1000),(695,1100),(640,1170),(560,1185),(470,1100),(430,1080),(380,1189),(240,1189)]); mirror[(ship | tug) > 0] = 0
buoy = mask([(1306,1035),(1306,985),(1330,960),(1362,962),(1385,1000),(1392,1040),(1420,1080),(1390,1095),(1340,1080)]); far = mask([(700,905),(702,790),(715,784),(745,784),(765,800),(765,905)],[(1005,912),(1010,880),(1050,884),(1056,912)],[(815,905),(815,860),(828,860),(828,905)]); far[(ship | tug) > 0] = 0
yy, xx = np.mgrid[0:p.H, 0:p.W]; p.cls[:] = np.where(yy < HOR+1, 1, 8); p.cls[mirror > 0] = 9; p.cls[ship > 0] = 12; p.cls[tug > 0] = 13; p.cls[buoy > 0] = 14; p.cls[far > 0] = 15; p.show_labels("tem_labels.png")
def z_of(x, y, k):
    z = np.where(y > HOR+1, np.minimum(EYE*F/np.maximum(y-HOR, 1), 340.), 390.); z = np.where(k == 1, 390., z); z = np.where(k == 12, 62., z); z = np.where(k == 13, 50., z); z = np.where(k == 14, EYE*F/(1066-HOR), z); return np.where(k == 15, 140., z)
GROUP = {1: 0, 8: 1, 9: 3, 12: 2, 13: 2, 14: 4, 15: 4}; rows = []; whole = p.big.copy(); small = p.small.copy()
def take(st, keep, src):
    for r in st:
        if not keep(r): continue
        k = int(r[5]); own = {9: mirror, 12: ship, 13: tug}.get(k)
        if own is not None and src == 0:                               # what sails must not carry pieces of the sky with it: shorten strokes that run out of the shape
            r = np.array(r, float); inn = lambda t: all(0 <= int(r[1]+q*t*np.sin(r[2])) < p.H and 0 <= int(r[0]+q*t*np.cos(r[2])) < p.W and own[int(r[1]+q*t*np.sin(r[2])), int(r[0]+q*t*np.cos(r[2]))] for q in (-r[3]*.42, r[3]*.42)); t = next((t for t in (1, .8, .6, .42) if inn(t)), .3); r[3] *= t; r[4] = min(r[4], r[3]*.8)
        rows.append([int(r[0]*10), int(r[1]*10), int((r[2] % np.pi)*1000), int(r[3]*10), int(r[4]*10), int(z_of(r[0], r[1], k)*10), GROUP[k], int(r[6]), src])
take(p.find_strokes(size=1.9, seed=2), lambda r: r[5] in (1, 8), 0); n1 = len(rows); fine = p.find_strokes(size=1.0, seed=3); take(fine, lambda r: r[5] in (9, 12, 13, 14, 15), 0); n2 = len(rows)
# the ships are going to move a little, so there must be sky and water behind them
hull = np.maximum(np.maximum(ship, tug), mirror); under = np.where(yy < HOR+1, 1, 8).astype(np.uint8); p.cls[:] = under; p.heal(cv2.dilate(hull, np.ones((9, 9), np.uint8)), patch=60, tries=140, reach=330)
# the broad colour is drawn across the gap from its rim; the marks of the brush are borrowed from the same height further right
q = 4; hole = cv2.dilate(hull, np.ones((31, 31), np.uint8)); lo = cv2.resize(whole, (p.W//q, p.H//q), interpolation=cv2.INTER_AREA).astype(np.float32); lh = cv2.resize(hole, (p.W//q, p.H//q), interpolation=cv2.INTER_NEAREST) > 0; hq = HOR//q; keep = lo.copy(); lo[lh] = np.nan
for band in (slice(0, hq), slice(hq, None)):
    b = lo[band]; h = lh[band]; X = np.arange(b.shape[1])
    for y in range(b.shape[0]):
        if h[y].any(): b[y, h[y]] = np.stack([np.interp(X[h[y]], X[~h[y]], cv2.GaussianBlur(keep[band][y:y+1], (0, 0), 6)[0, ~h[y], c]) for c in range(3)], 1)
    for _ in range(400): m2 = cv2.blur(b, (3, 5)); b[h] = m2[h]
low = cv2.resize(lo, (p.big.shape[1], p.big.shape[0]), interpolation=cv2.INTER_CUBIC); wf = whole.astype(np.float32); fine2 = wf - cv2.GaussianBlur(wf, (0, 0), 26); fine2 = np.roll(fine2, -int(520*p.K), axis=1); a = cv2.GaussianBlur(cv2.resize(cv2.dilate(hull, np.ones((13, 13), np.uint8)).astype(np.float32), (p.big.shape[1], p.big.shape[0])), (0, 0), 9)[..., None]; p.big = np.clip(wf*(1-a)+(low+fine2)*a, 0, 255).astype(np.uint8); p.refresh(); st = p.find_strokes(size=2., seed=4); take(st, lambda r: hull[int(np.clip(r[1], 0, p.H-1)), int(np.clip(r[0], 0, p.W-1))] > 0, 1); print("strokes", n1, n2-n1, len(rows)-n2)
W2 = 2048; top = cv2.resize(whole, (W2, round(W2*p.H/p.W)), interpolation=cv2.INTER_AREA); low = cv2.resize(p.big, (W2//2, round(W2//2*p.H/p.W)), interpolation=cv2.INTER_AREA); sheet = np.zeros((top.shape[0]+low.shape[0], W2, 3), np.uint8); sheet[:top.shape[0]] = top; sheet[top.shape[0]:, :low.shape[1]] = low; sheet[top.shape[0]:, low.shape[1]:] = low.mean((0, 1))
cv2.imwrite(f"{web}/temeraire.jpg", sheet, [cv2.IMWRITE_JPEG_QUALITY, 80])
# the strokes, three pixels each: x and y in twelve bits, angle, length, width, depth on a log scale, group + layer + source
R = np.array(rows, float); n = len(R); X = np.clip(np.round(R[:, 0]/10/1600*4095), 0, 4095).astype(int); Y = np.clip(np.round(R[:, 1]/10/1200*4095), 0, 4095).astype(int); by = lambda v: np.clip(np.round(v), 0, 255).astype(int)
px = np.stack([X >> 4, (X & 15) << 4 | Y >> 8, Y & 255, by(R[:, 2]/1000/np.pi*255), by(R[:, 3]/10/1.2), by(R[:, 4]/10*4), by(np.log(R[:, 5]/10/4)/np.log(110)*255), (R[:, 6]*8+np.minimum(R[:, 7], 3)+4*R[:, 8]).astype(int), np.zeros(n, int)], 1); w3 = 1023; q = np.zeros((int(np.ceil(n/341))*341, 9), np.uint8); q[:n] = px; q[n:, 4] = 0; print("lengths", R[:, 3].max()/10, "widths", R[:, 4].max()/10)
cv2.imwrite(f"{web}/temeraire.png", q.reshape(-1, w3, 3)[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 9]); print("split", top.shape[0]/sheet.shape[0])
# ---------- the sky all round, for the water, the haze and the storm's own strokes to turn to ----------
p.big = p.big.copy(); p.refresh(); m = (yy < HOR-4)
from panorama import Pan, lerp
fan = lambda az, el: .5*np.arctan(el*1.1/(np.abs(np.sin(az-.42))+.3))*np.tanh(3*np.sin(az-.42))*smooth(-.2, .6, np.cos(az-.42))+.06; pan = Pan(p, 9, fan)
def dusk(az, el):
    e = np.degrees(el); f = lambda k, st=1.: pan.field(az, el, k, stretch=st); sun = np.cos(az-.42); c = lerp(np.ones(az.shape+(3,))*np.array([142, 150, 160.]), [172, 188, 200], smooth(-1., 1.3, f(4.)))
    c = lerp(c, [136, 124, 130], .85*smooth(0, 1.5, f(3.4))); c = lerp(c, [174, 150, 126], .8*smooth(.3, 1.7, f(4.)+.6*smooth(25, 70, e)-.4*sun)); c = lerp(c, [116, 166, 200], .7*smooth(.4, 1.7, f(5.)+.7*sun*smooth(55, 10, e)-.3)); c = lerp(c, [92, 130, 196], .6*smooth(1.1, 2., f(6.5, .6)+.6*sun*smooth(4, 20, e)))
    c = lerp(c, [150, 124, 120], .75*smooth(13, 0, e)*smooth(.75, -.1, sun)); return np.clip(lerp(c, [96, 150, 210], .6*np.exp(-(e/9)**2)*smooth(.45, 1., sun)), 0, 255)
p.sky(mask=m, colour=dusk, scale=1.5, hold=60., angle=fan); s = cv2.imread(f"{p.web}/sky.png"); k = round(SUNWARD/(2*np.pi)*s.shape[1]); s = np.roll(s, k, axis=1); cv2.imwrite(f"{web}/dusk.png", s); cv2.imwrite(f"{p.build}/dusk.png", s); p.save("tem_healed.png", p.small)
for f in ("temeraire.jpg", "temeraire.png", "dusk.png"): print(f, round(os.path.getsize(f"{web}/{f}")/1e6, 2), "MB")
