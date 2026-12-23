import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
# Munch painted a blotchy border of earth, red and blue round the left, right and lower edge. The picture proper ends inside it, and that is where we cut.
HOR, SUN = 358., (748., 272.)
p = Painting("sun", "sun.jpg", crop=(.0135, .002, .9835, .9035), hor=HOR, hw=2.3, eye=3.2)
SKY, SEA, MEADOW, LD, CR, RS, LH, RH, TREE = 1, 6, 4, 7, 8, 9, 10, 11, 12
W, H, F = p.W, p.H, p.F
# ---------- outlines, read off the picture (1600 wide) ----------
shore = [(440,521),(454,512),(475,516),(485,520),(498,532),(492,546),(500,551),(527,560),(552,562),(601,574),(650,579),(702,581),(772,578),(811,579),(842,584),(937,583),(958,578),(1040,566)]
lh_top = [(0,249),(24,254),(42,262),(63,263),(80,253),(105,254),(140,258),(168,270),(196,279),(224,293),(248,310),(266,333),(275,352),(290,375),(315,399),(343,427),(364,452),(378,476),(399,497),(420,513),(437,527),(446,541)]
ld_top = [(0,505),(45,505),(87,512),(140,519),(182,524),(227,534),(280,547),(315,557),(350,564),(378,573),(402,582),(425,597),(451,608),(469,625),(490,646),(521,681)]
cr_top = [(513,679),(541,677),(559,675),(580,689),(608,714),(629,738),(636,724),(650,722),(681,735),(706,765),(727,768),(755,766),(790,749),(818,740),(860,730),(895,717),(930,700),(947,679),(965,653)]
rs_top = [(965,653),(987,624),(1009,608),(1040,591),(1042,571),(1086,554),(1116,543),(1142,530),(1165,511),(1187,512),(1210,511),(1247,504),(1285,498),(1322,487),(1360,492),(1397,502),(1424,513),(1450,532),(1484,541),(1525,543),(1562,536),(1600,520)]
rh_top = [(1116,543),(1142,530),(1165,511),(1187,481),(1210,459),(1229,440),(1247,421),(1249,399),(1259,380),(1272,361),(1276,342),(1285,324),(1292,309),(1300,294),(1326,287),(1360,285),(1390,290),(1420,303),(1450,320),(1480,335),(1502,342),(1600,342)]
p.cls[:] = SKY
p.poly(SEA, [(0,356),(280,352),(440,354),(550,358),(700,361),(870,362),(1300,364),(1300,700),(0,700)])
p.poly(MEADOW, shore+[(1040,591),(1009,608),(987,624),(965,653)]+cr_top[::-1]+[(521,681),(400,640),(430,560)])
p.poly(LH, lh_top+[(455,545),(462,555),(444,573),(443,590),(451,608)]+[(0,700)])
p.poly(RH, rh_top+[(1600,700),(1200,700),(1100,560)])
p.poly(LD, ld_top+[(521,862),(0,862)]); p.poly(RS, rs_top+[(1600,862),(930,862),(930,700),(947,679)]); p.poly(CR, cr_top+[(965,862),(470,862),(470,745),(500,735),(513,700)])
# trees: green, inside a loose outline
lab = lab_of(cv2.GaussianBlur(p.small, (0, 0), 1.2)); loose = np.zeros((H, W), np.uint8)
for q in ([(968,625),(1000,605),(1040,605),(1066,640),(1080,632),(1128,630),(1140,655),(1165,648),(1190,680),(1218,705),(1216,745),(1195,772),(1180,862),(1090,862),(1070,790),(1000,785),(995,735),(965,690)], [(1240,730),(1262,718),(1310,722),(1322,742),(1312,775),(1275,850),(1262,862),(1170,862),(1180,820),(1210,830),(1238,800)], [(850,770),(870,752),(915,752),(935,775),(935,800),(960,820),(960,862),(862,862),(850,800)]): cv2.fillPoly(loose, [np.array(q, np.int32)], 1)
green = ((lab[..., 1] < -3) & (lab[..., 2] > 9) | (lab[..., 2] > 45) | (lab[..., 1] < -14)) & (loose > 0)
green = cv2.morphologyEx(green.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(2, (15, 15))); green = cv2.morphologyEx(green, cv2.MORPH_OPEN, cv2.getStructuringElement(2, (9, 9))) & loose
p.cls[green > 0] = TREE
#--
if __name__ == "__main__": p.show_labels()
sys.path.insert(0, p.dir); import land
from paint import _grow
O = dict(shore=shore+[(400,521),(1090,556)], ld_top=ld_top, cr_top=cr_top, rs_top=rs_top, lh_top=lh_top, rh_top=rh_top)
X, Z, G, what = land.make(O, F, HOR); STEP = land.SIZE/land.N; cls = p.cls

# ---------- the thin colour under the marks ----------
def spread(img, m): _, lb = cv2.distanceTransformWithLabels((~m).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(m); lut = np.zeros((lb.max()+1,)+img.shape[2:], img.dtype); lut[lb[ys, xs]] = img[ys, xs]; return lut[lb]
soft = cv2.GaussianBlur(p.small, (0, 0), 1.0); wash = soft.copy(); under = cls.copy(); under[(cls == TREE)] = RS; under[(cls == TREE) & (np.arange(W)[None] < 966)] = CR
for k in (SKY, SEA, MEADOW, LD, CR, RS, LH, RH):
    m = (cls == k) if k not in (RS, CR) else ((cls == k) & (cv2.dilate((cls == TREE).astype(np.uint8), np.ones((9, 9))) == 0)); f = spread(soft, m); half = cv2.resize(f, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
    if k in (SKY, SEA, LD, RS, CR):                              # the light ground shows between dark marks: take a high percentile, not the middle
        L = lab_of(half)[..., 0]; b = [cv2.medianBlur(half, 21)]; hi = cv2.dilate(cv2.medianBlur(half, 5), cv2.getStructuringElement(2, (13, 13))); med = cv2.addWeighted(b[0], .55, cv2.medianBlur(hi, 21), .45, 0)
    else: med = cv2.medianBlur(half, 25)
    med = cv2.GaussianBlur(cv2.resize(med, (W, H)), (0, 0), 3); wash[under == k] = med[under == k]
p.save("wash.png", wash)

# ---------- the marks ----------
def marks(n=150000, S=2, seed=3):
    """Every separate dash, bar, line and hatch: found by growing strokes of one colour, kept where they differ from the wash beneath, best first, no two on the same spot."""
    p._analyse(S, 5.); HH, WW = p.th.shape; rng = np.random.default_rng(seed); wl = cv2.resize(lab_of(wash), (WW, HH)); d = np.linalg.norm((p.sm-wl)*np.float32([.75, 1.2, 1.]), axis=2); ys, xs = np.where((d > 11) & (p.co > .2)); sel = rng.choice(len(ys), min(n, len(ys)), replace=False); out = []
    for i in sel:
        sx, sy = float(xs[i]), float(ys[i]); a = float(p.th[ys[i], xs[i]]); e, c = _grow(p.sm, p.th, p.C, sx, sy, a, 150, 26, 11, .5); L, w = e[0]+e[1], e[2]+e[3]
        if L < 12 or w < 3 or L/w < 1.3: continue
        cx, cy = sx+np.cos(a)*(e[0]-e[1])/2-np.sin(a)*(e[2]-e[3])/2, sy+np.sin(a)*(e[0]-e[1])/2+np.cos(a)*(e[2]-e[3])/2
        if not (2 < cx < WW-2 and 2 < cy < HH-2): continue
        diff = float(np.linalg.norm((c-wl[int(cy), int(cx)])*[.75, 1.2, 1.]));
        if diff < 12: continue
        out.append((cx, cy, a, L, w, *c, diff, diff*np.sqrt(L*min(w, 14))))
    q = np.array(out, np.float32); q = q[np.argsort(-q[:, 9])]; cover = np.zeros((HH, WW), np.uint8); keep = []
    for r in q:
        cx, cy, a, L, w = r[:5]; box = np.int32(cv2.boxPoints(((float(cx), float(cy)), (float(L)*.9, max(float(w)*.9, 3)), float(np.degrees(a))))); x0, y0 = np.maximum(box.min(0), 0); x1, y1 = box.max(0)+1; m = np.zeros((min(y1, HH)-y0, min(x1, WW)-x0), np.uint8)
        if m.size == 0: continue
        cv2.fillPoly(m, [box-[x0, y0]], 1); s = cover[y0:y0+m.shape[0], x0:x0+m.shape[1]]
        if (s*m).sum() > .32*m.sum(): continue
        s |= m; keep.append(r)
    q = np.array(keep); q[:, [0, 1, 3, 4]] /= S; print("marks", len(q)); return q
f = f"{p.build}/cache/marks.npy"; key = hashlib.md5(wash.tobytes()+cls.tobytes()).hexdigest()
if os.path.exists(f) and open(f+".key").read() == key: Q = np.load(f)
else: Q = marks(); np.save(f, Q); open(f+".key", "w").write(key)
kq = cls[Q[:, 1].astype(int), Q[:, 0].astype(int)]
if __name__ == "__main__" and "marks" in sys.argv:
    v = wash.copy(); bgr = cv2.cvtColor(np.clip(Q[:, 5:8], [0, -127, -127], [100, 127, 127]).astype(np.float32)[None], cv2.COLOR_LAB2BGR)[0]*255
    for r, c in zip(Q, bgr): cv2.fillPoly(v, [np.int32(cv2.boxPoints(((float(r[0]), float(r[1])), (float(r[3]), float(r[4])), float(np.degrees(r[2])))))], [float(t) for t in c])
    p.save("marks.png", np.vstack([wash, v]))
if __name__ == "__main__" and "marks" in sys.argv: sys.exit()

# ---------- how far away everything is ----------
lo = {LD: 7., CR: 9., RS: 9., LH: 26., RH: 30., MEADOW: 15.}; hi = {LD: 22., CR: 24., RS: 42., LH: 58., RH: 64., MEADOW: 66.}
def depth(x, y, k):
    x, y, k = np.asarray(x, float), np.asarray(y, float), np.asarray(k); z = np.full(len(x), 780.); m = k == SEA; z[m] = np.minimum((3.2-land.SEA_Y)/np.maximum((y[m]-HOR)/F, 1e-3), 700)
    for v in lo: m = k == v; z[m] = land.march(G, x[m], y[m], F, HOR, lo[v], hi[v], land.SEA_Y)
    m = k == TREE; z[m] = 11.7-.35*np.sin(x[m]*.045)-.25*np.cos(y[m]*.06); return z
st = p.find_strokes(size=.92, sig=6.); z = depth(st[:, 0], st[:, 1], st[:, 5].astype(int)); p.canvas(z)

# ---------- the painter's marks on the land, put where they lie in the world ----------
gy, gx = np.gradient(G, STEP); nrm = np.dstack([-gx, np.ones_like(gx), -gy]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
rgb = cv2.cvtColor(np.clip(Q[:, 5:8], [0, -127, -127], [100, 127, 127]).astype(np.float32)[None], cv2.COLOR_LAB2RGB)[0]*255
on = np.isin(kq, list(lo)); q = Q[on]; k = kq[on]; c, s_ = np.cos(q[:, 2]), np.sin(q[:, 2]); zc = depth(q[:, 0], q[:, 1], k); ends = []
for sg in (-1, 1): ex, ey = q[:, 0]+sg*c*q[:, 3]*.42, q[:, 1]+sg*s_*q[:, 3]*.42; ze = depth(ex, ey, k); ze = np.clip(ze, zc-q[:, 3]/F*zc*1.5, zc+q[:, 3]/F*zc*1.5); ends.append(np.stack(p.at(ex, ey, ze), 1))
mid = np.stack(p.at(q[:, 0], q[:, 1], zc), 1); d3 = ends[1]-ends[0]; L3 = np.linalg.norm(d3, axis=1)/.84; d3 /= np.linalg.norm(d3, axis=1, keepdims=True); n3 = np.stack([land.look(nrm[..., i], mid[:, 0], mid[:, 2]) for i in range(3)], 1)
view = mid-[0, 3.2, 0]; view /= np.linalg.norm(view, axis=1, keepdims=True); face = np.abs((n3*view).sum(1)); wide = q[:, 4]/F*zc/np.clip(face, .35, 1); L3 = np.minimum(L3, q[:, 3]/F*zc*2.6)
paint = [[round(float(v), 2) for v in (*m, *d, l, *n, w)]+[int(v) for v in r] for m, d, l, n, w, r in zip(mid, d3, L3, n3, wide, rgb[on])]; print("marks on the land", len(paint))
# ... and those in the sky and on the water, by angle: distance from the sun, and which way round it
light = np.isin(kq, [SKY, SEA]); q = Q[light]; D = np.stack([(q[:, 0]-800)/F, (HOR-q[:, 1])/F, np.ones(len(q))], 1); D /= np.linalg.norm(D, axis=1, keepdims=True)
S0 = np.array([(SUN[0]-800)/F, (HOR-SUN[1])/F, 1.]); S0 /= np.linalg.norm(S0); right = np.cross([0, 1, 0], S0); right /= np.linalg.norm(right); up = np.cross(S0, right)
rr = np.arccos(np.clip(D@S0, -1, 1)); th = np.arctan2(D@up, D@right); turn = np.mod(-q[:, 2]-th+np.pi/2, np.pi)-np.pi/2      # turn: 0 along the ray, ±90° along the ring
sky_marks = [[round(float(v), 3) for v in (a, b, t, l/F, w/F)]+[int(v) for v in r]+[int(kk == SEA)] for a, b, t, l, w, r, kk in zip(rr, th, turn, q[:, 3], q[:, 4], rgb[light], kq[light])]

# ---------- the library: his own dashes, sorted by colour, and patches of thin paint ----------
La, A, B = Q[:, 5], Q[:, 6], Q[:, 7]; asp = Q[:, 3]/Q[:, 4]; good = (asp > 2) & (Q[:, 3] > 13); p._analyse(2, 5.); p.cand_at = (2, 5.); p.cand = np.column_stack([Q[:, 0]*2, Q[:, 1]*2, Q[:, 2], Q[:, 3]*2, Q[:, 4]*2, Q[:, 9], Q[:, 5:8]]).astype(np.float32)
C_ = np.hypot(A, B); groups = {
 "teal": (good & (A < -9) & (B < 9) & (La > 38), 44), "leaf": (good & (A < -5) & (B > 14), 40), "yellow": (good & (B > 32) & (A > -6) & (La > 48), 44), "red": (good & (A > 21) & (La < 72), 44), "rose": (good & (A > 10) & (La >= 66), 20),
 "blue": (good & (B < -13) & (La > 44), 46), "navy": (good & (B < -7) & (La <= 44), 44), "black": (good & (La < 34) & (B >= -7), 34), "violet": (good & (La >= 44) & (La < 74) & (B < 3) & (C_ < 14), 44), "earth": (good & (A > 4) & (B > 3) & (La < 62) & (A < 21), 34), "white": (good & (La > 86), 20)}
p.library(groups, cell=(512, 80), calm=(), look_at=400)
for name, (first, n) in p.atlas["ranges"].items():                # a cut that caught the paint beside the stroke is replaced by a true one
    sl_ = p.atlas["strokes"][first:first+n]; m3 = lab_of(np.array([[t[4:7][::-1] for t in sl_]], np.float32))[0]; mid_ = np.median(m3, axis=0); bad = np.linalg.norm((m3-mid_)*[.5, 1, 1], axis=1) > 38; fine = np.where(~bad)[0]
    for j, i in enumerate(np.where(bad)[0]): p.atlas["strokes"][first+i] = list(sl_[fine[j % len(fine)]])
def patches(name, mask, want, cw=300, ch=78, span=(95, 25), seed=1):
    """Pieces of thin, streaky colour with a brush's ragged outline, cut from quiet parts of the picture."""
    rng = np.random.default_rng(seed); f = p.full.shape[1]/1600; ys, xs = np.where(cv2.erode(mask.astype(np.uint8), np.ones((9, 9))) > 0); best = []; L0 = lab_of(cv2.GaussianBlur(p.small, (0, 0), 1.)); gx_ = np.abs(cv2.Sobel(L0[..., 0], cv2.CV_32F, 1, 0))+np.abs(cv2.Sobel(L0[..., 0], cv2.CV_32F, 0, 1)); busy = cv2.blur(gx_, (31, 31))
    for i in rng.choice(len(ys), 900): best.append((busy[ys[i], xs[i]]*(1+.3*rng.random()), xs[i], ys[i], rng.uniform(0, np.pi)))
    got = []; best.sort()
    for b, x, y, a in best:
        if len(got) >= want: break
        if any(np.hypot(x-u, y-v) < 16 for u, v, _ in got): continue
        got.append((x, y, a))
    out = []
    for j, (x, y, a) in enumerate(got):
        sc = span[0]*f/cw; M = np.array([[np.cos(a)*sc, -np.sin(a)*sc, 0], [np.sin(a)*sc, np.cos(a)*sc, 0]], np.float32); M[:, 2] = np.array([x*f, y*f])-M[:, :2]@np.array([cw/2, ch/2]); im = cv2.warpAffine(p.full, M, (cw, ch), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
        li = lab_of(im); far_ = cv2.dilate((np.linalg.norm((cv2.GaussianBlur(li, (0, 0), 1.5)-np.median(li.reshape(-1, 3), axis=0))*[.8, 1.2, 1.], axis=2) > 8).astype(np.uint8), np.ones((9, 9))); im = cv2.inpaint(im, far_, 5, cv2.INPAINT_TELEA)      # any mark that strayed in is painted out
        im = np.clip(im.astype(np.float32)-cv2.GaussianBlur(im.astype(np.float32), (0, 0), 22)+np.median(im.reshape(-1, 3), axis=0), 0, 255); u, v = np.meshgrid((np.arange(cw)+.5)/cw*2-1, (np.arange(ch)+.5)/ch*2-1); hair = cv2.GaussianBlur(rng.normal(size=(ch, cw)).astype(np.float32), (0, 0), sigmaX=30, sigmaY=1.1); hair /= hair.std()
        e = cv2.GaussianBlur(rng.normal(size=(ch, 2)).astype(np.float32), (0, 0), sigmaX=.01, sigmaY=1.6); e /= e.std(); end = 1-np.abs(u)-.07-.05*np.where(u < 0, e[:, :1], e[:, 1:])-.12*np.abs(v)**3; side = 1-np.abs(v)-.08-.06*np.sin(u*3+j)-.03*hair
        al = np.clip(end/.03, 0, 1)*np.clip(side/.07, 0, 1); dry = np.clip((u*(1 if j % 2 else -1)-.15)/.85, 0, 1); al *= np.clip(1.15-dry*np.clip(hair*.8+.35, 0, 1.4), 0, 1); im = im*(1+.022*hair[..., None]); out.append((np.clip(im, 0, 255).astype(np.uint8), al))
    return out
at = len(p.atlas["strokes"]); cw, ch = 512, 80; rows_now = p.atlas_img.shape[0]//ch; quiet = np.ones((H, W), bool)
w1 = {"wash_sky": (cls == SKY) & (lab_of(wash)[..., 0] > 82), "wash_rock": np.isin(cls, [LD, RS, CR]) & (lab_of(wash)[..., 0] > 66), "wash_dark": np.isin(cls, [LH, RH]), "wash_green": cls == MEADOW, "wash_sea": (cls == SEA) & (lab_of(wash)[..., 1] < -3)}
cells = []
for i, (name, m) in enumerate(w1.items()): o = patches(name, m, 14, seed=i+3); p.atlas["ranges"][name] = [at+len(cells), len(o)]; cells += o; print(" ", name, len(o))
need = -(-(at+len(cells))//8); big = np.zeros((need*ch, 8*cw, 4), np.uint8); big[:p.atlas_img.shape[0]] = p.atlas_img[:need*ch]
for i, (im, al) in enumerate(cells): r, c = divmod(at+i, 8); hh, ww = al.shape; big[r*ch:(r+1)*ch, c*cw:(c+1)*cw, :3] = cv2.copyMakeBorder(im, 0, ch-hh, 0, cw-ww, cv2.BORDER_REPLICATE); big[r*ch:r*ch+hh, c*cw:c*cw+ww, 3] = enc(al); p.atlas["strokes"].append([c*cw, r*ch, ww, hh, *[round(float(t), 1) for t in im[al > .5].mean(0)[::-1]], float(ww), float(hh)])
p.atlas_img = big; p.atlas["size"] = [big.shape[1], big.shape[0]]; al = big[..., 3:]/255.; p.save("library.png", cv2.resize((128*(1-al)+big[..., :3]*al).astype(np.uint8), None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA)); print("library", len(p.atlas["strokes"]))

# ---------- the ground plan ----------
from scipy.ndimage import gaussian_filter, label as components, binary_erosion
slope = np.hypot(gx, gy); az = np.arctan2(S0[0], S0[2]); tan = np.tan(np.radians(11)); dark = np.zeros_like(G)
for t in np.concatenate([np.arange(.5, 12, .5), np.arange(12, 48, 1.5)]): h = land.look(G, X+np.sin(az)*t, Z+np.cos(az)*t); dark = np.maximum(dark, (np.maximum(h, land.SEA_Y)-t*tan-np.maximum(G, land.SEA_Y))/(.12+.03*t))
sunward = nrm@np.array([np.sin(az)*.97, .24, np.cos(az)*.97]); lit = np.clip(sunward*1.5+.18, 0, 1)*(1-np.clip(dark, 0, 1)); lit = gaussian_filter(lit, .8)
# colour: his, where he painted it; elsewhere what his rocks do when they face the sun or turn from it
zz = np.maximum(Z, .5); px_, py_ = 800+X/zz*F, HOR-(G-3.2)/zz*F; inside = (Z > 6.6) & (px_ > 6) & (px_ < 1594) & (py_ > 200) & (py_ < 856) & (G > land.SEA_Y); vis = np.zeros_like(inside); idx = np.where(inside); hit = land.march(G, px_[idx], py_[idx], F, HOR, 6.45, 90., land.SEA_Y); vis[idx] = hit > Z[idx]-.9
kk = np.zeros_like(cls, shape=G.shape); kk[idx] = cls[py_[idx].astype(int), px_[idx].astype(int)]; vis &= np.isin(kk, list(lo)); wl = wash[..., ::-1].astype(np.float32); own = np.zeros(G.shape+(3,), np.float32); own[vis] = wl[py_[vis].astype(int), px_[vis].astype(int)]
def tone(*pts): t = np.array([a for a, _ in pts]); return lambda v: np.stack([np.interp(v, t, [c[i] for _, c in pts]) for i in range(3)], -1)
rock = tone((0, (128, 122, 152)), (.18, (158, 146, 164)), (.36, (196, 178, 178)), (.55, (222, 204, 196)), (.80, (234, 212, 196)), (1, (238, 204, 176))); nz1, nz2 = land.noise(X*.09, Z*.09, 41), land.noise(X*.31, Z*.31, 42); col = rock(np.clip(lit+.10*nz1+.05*nz2, 0, 1))
stain = [land.noise(X*f_+s_, Z*f_*1.3, s_) for f_, s_ in ((.13, 51), (.10, 52), (.17, 53), (.12, 54))]      # his rocks are never one colour: teal-grey, orange, rose and mauve in patches
for q_, c_, a_ in zip(stain, ((150, 176, 170), (222, 164, 122), (216, 178, 186), (170, 156, 184)), (.55, .6, .5, .5)): m_ = np.clip((q_-.22)/.3, 0, 1)[..., None]*a_*(.45+.55*lit[..., None]); col = col*(1-m_)+np.array(c_)*(.62+.42*lit[..., None])*m_
hollow = np.clip((gaussian_filter(G, 14)-gaussian_filter(G, 2))/.9+.28, 0, 1)*np.clip(1.25-slope*2.1, 0, 1)*np.clip((G-land.SEA_Y-1.4)/1.2, 0, 1)*(np.hypot(X, Z-3) > 5)*np.clip(.55+.8*nz1, 0, 1); meadow = np.clip(hollow*1.7-.35, 0, 1); green = tone((0, (118, 136, 104)), (.4, (164, 172, 92)), (.8, (196, 190, 92)), (1, (214, 194, 96)))(lit); col = col*(1-meadow[..., None])+green*meadow[..., None]
shore_ = np.clip((land.SEA_Y+1.1-G)/1., 0, 1)[..., None]; col = col*(1-.6*shore_)+np.array([150, 160, 170])*.6*shore_; w = vis.astype(np.float32); soft_w = gaussian_filter(w, 2.2); ext = np.stack([gaussian_filter(own[..., i]*w, 2.2) for i in range(3)], -1)/np.maximum(soft_w, 1e-3)[..., None]; near = np.clip(soft_w*2.4, 0, 1)[..., None]; col = np.where(vis[..., None], own, col*(1-near)+ext*near); meadow = np.where(vis, kk == MEADOW, meadow*(1-near[..., 0])+near[..., 0]*(gaussian_filter((vis & (kk == MEADOW)).astype(np.float32), 2.2)/np.maximum(soft_w, 1e-3)))
# where a visitor may walk: not up walls, not into the sea, and only what can be reached from the frame
gs = gaussian_filter(G, 1.2); sl = np.hypot(*np.gradient(gs, STEP)); ok = (sl < .95) & (G > land.SEA_Y+.12) & (np.abs(X) < 90) & (Z > -78); ok[(Z < 7.4) & (Z > 1) & (np.abs(X) < 5.2)] = True; ok = ~binary_erosion(~ok, iterations=1) if False else ok; lb, n = components(ok); ok = lb == lb[int((9-land.Z0)/STEP), int((0-land.X0)/STEP)]; print("walkable share of the map", round(ok.mean(), 3), "reaches the reef's end", bool(ok[int((104.5-land.Z0)/STEP), int((19-land.X0)/STEP)]), "the pines", bool(ok[int((65-land.Z0)/STEP), int((-28-land.X0)/STEP)]), "behind", bool(ok[int((-30-land.Z0)/STEP), int((0-land.X0)/STEP)]))
# ---------- pines: tall ones on the hidden shelf, and scattered over the coast behind; each throws a long shadow away from the sun ----------
rng = np.random.default_rng(8); pines = []; at_ = lambda a, x, z: float(land.look(a.astype(np.float32), [x], [z])[0])
def free(x, z, gap): return all(np.hypot(x-u[0], z-u[2]) > gap for u in pines)
for _ in range(4000):
    if len(pines) >= 17: break
    z_ = rng.uniform(60.5, 68.); x = rng.uniform(-.47, -.375)*z_; y = at_(G, x, z_); top = 3.2-(np.interp(800+x/z_*F, *zip(*lh_top))-HOR)/F*z_-.4; h_ = min(rng.uniform(7.5, 10.5), top-y)
    if h_ < 4.6 or at_(ok, x, z_) < .9 or y < land.SEA_Y+.3 or not free(x, z_, 1.55): continue
    pines.append((x, y, z_, h_))
grove = len(pines); centres = [(rng.uniform(-80, 80), rng.uniform(-70, 30)) for _ in range(40)]
for cx, cz in centres:
    for _ in range(rng.integers(2, 6)):
        x, z_ = cx+rng.normal(0, 2.6), cz+rng.normal(0, 2.6); y = at_(G, x, z_)
        if np.hypot(x, z_-4) < 10 or z_ > 0 and abs(x) < z_*800/F+4 or at_(slope, x, z_) > .5 or y < -7 or not free(x, z_, 1.9) or abs(x) > 86 or z_ < -76: continue
        pines.append((x, y, z_, rng.uniform(5.5, 9.5)))
print("pines", grove, len(pines))
for x, y, z_, h_ in pines:                                       # shadow: along the sun's way, falling on whatever ground is there
    for t in np.arange(0, h_*4.2, .2):
        u, v = int((x-np.sin(az)*t-land.X0)/STEP), int((z_-np.cos(az)*t-land.Z0)/STEP); hh_ = y+h_-t*np.tan(np.radians(13)); 
        if not (2 < u < land.N-3 and 2 < v < land.N-3): break
        crown = t > h_*.55*4.33*.55; rad = 1 if not crown else int(2+3.2*np.sin(np.clip((t-h_*1.3)/(h_*2.9), 0, 1)*np.pi)); lit[v-1:v+2, u-rad:u+rad+1] *= .55; col[v-1:v+2, u-rad:u+rad+1] = col[v-1:v+2, u-rad:u+rad+1]*.72+np.array([104, 112, 158])*.28
h16 = np.clip((G+14)/34*65535, 0, 65535).astype(np.uint16); g = Map(land.X0, land.Z0, land.SIZE, land.N); g.write(p, [(h16 >> 8)/255., (h16 & 255)/255., lit]); from PIL import Image
Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(f"{p.web}/cover.webp", quality=88, method=5); crease = np.clip((gaussian_filter(G, 3.2)-gaussian_filter(G, 1.0)-.045)/.12, 0, 1)*(G > land.SEA_Y-.3)*(1-meadow*.6); crease = gaussian_filter(crease, .9)*.75
g.write(p, [meadow, crease, vis.astype(float)], name="plan.png"); cv2.imwrite(f"{p.web}/walk.png", ok.astype(np.uint8)*255)
p.save("plan.png", np.vstack([np.hstack([np.clip(col, 0, 255).astype(np.uint8)[::-1, :, ::-1], np.dstack([enc(lit[::-1])]*3)]), np.hstack([np.dstack([enc(a[::-1].astype(float)) for a in (meadow, ok, crease)]), cv2.applyColorMap(enc(G[::-1], -12, 14), cv2.COLORMAP_TURBO)])]))

# ---------- the sky all round ----------
def sky_colour(AZ, EL):
    D = np.stack([np.cos(EL)*np.sin(AZ), np.sin(EL), np.cos(EL)*np.cos(AZ)], -1); r = np.arccos(np.clip(D@S0, -1, 1)); n = p.noise3(D, 2.2, 0); c = tone((0, (238, 226, 220)), (.7, (222, 208, 202)), (1.3, (208, 202, 208)), (2.1, (188, 194, 212)), (3.1, (206, 194, 206)))(np.clip(r+.22*n, 0, 3.1)); return c[..., ::-1]
AZ, EL = p.sky_dirs(); D = np.stack([np.cos(EL)*np.sin(AZ), np.sin(EL), np.cos(EL)*np.cos(AZ)], -1); far_sky = sky_colour(AZ, EL)
with np.errstate(all="ignore"): u, v = 800+D[..., 0]/D[..., 2]*F, HOR-D[..., 1]/D[..., 2]*F
seen = (D[..., 2] > .2) & (u > 0) & (u < W-1) & (v > 0) & (v < HOR-6); iu, iv = np.clip(np.nan_to_num(u), 0, W-1).astype(int), np.clip(np.nan_to_num(v), 0, H-1).astype(int); seen &= cls[iv, iu] == SKY       # his sky's own thin colour, let go softly at its edges; never the colour of a rock or a dark corner
w_ = np.where(seen, np.clip(np.minimum(np.minimum(u, W-u)/260, v/120+.25), 0, 1), 0); w_ = gaussian_filter(w_, 5)*gaussian_filter(seen.astype(float), 3); near_ = np.stack([gaussian_filter(np.where(seen, cv2.GaussianBlur(wash, (0, 0), 9)[iv, iu][..., i], 0).astype(float), 4)/np.maximum(gaussian_filter(seen.astype(float), 4), .02) for i in range(3)], -1); sk = far_sky*(1-w_[..., None])+near_*w_[..., None]
cv2.imwrite(f"{p.web}/sky.png", np.vstack([np.clip(sk, 0, 255).astype(np.uint8), np.zeros_like(sk, np.uint8)]))
p.export(quality=86, scene=dict(sun=[round(float(v), 5) for v in S0], marks=paint, pines=[[round(float(v), 2) for v in q] for q in pines], grove=grove, map=[land.X0, land.Z0, land.SIZE, land.N], sea=land.SEA_Y))
