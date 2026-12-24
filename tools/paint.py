"""Turning a scan of a painting into the pieces a walk-in world is made of. See ENGINE.md for how they are used.

Picture coordinates are always in a copy of the (cropped) painting 1600 px wide: x to the right, y down. World: metres, x right, y up, z into the picture.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import queue_up                              # waits for its turn when the machine is busy
import cv2, json, copy, hashlib, pickle, functools, numpy as np
from PIL import Image
from numba import njit
from pack_bins import write_strokes
from scipy.ndimage import map_coordinates, gaussian_filter
cv2.setNumThreads(4); cv2.ocl.setUseOpenCL(False)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
enc = lambda v, lo=0., hi=1.: np.clip((np.asarray(v, float)-lo)/(hi-lo)*255, 0, 255).astype(np.uint8)
def soften(im, s): return cv2.GaussianBlur(im.astype(np.float32) if im.dtype == bool else im, (0, 0), s)
def scaled(im, to, how=cv2.INTER_AREA): return cv2.resize(im, to, interpolation=how) if isinstance(to, tuple) else cv2.resize(im, None, fx=to, fy=to, interpolation=how)      # to: (width, height), or how many times as large
def scaled_hard(im, to): return scaled(im, to, cv2.INTER_NEAREST)                       # for labels: nothing in between
def _bytes(mask): return mask.astype(np.uint8) if mask.dtype == bool else mask
def _brush(n, oval): h, w = n if isinstance(n, tuple) else (n, n); return cv2.getStructuringElement(cv2.MORPH_ELLIPSE if oval else cv2.MORPH_RECT, (w, h))
def dilate(mask, n, oval=False): return cv2.dilate(_bytes(mask), _brush(n, oval))      # n: pixels across, or (high, wide)
def erode(mask, n, oval=False): return cv2.erode(_bytes(mask), _brush(n, oval))
def closed(mask, n, oval=False): return cv2.morphologyEx(_bytes(mask), cv2.MORPH_CLOSE, _brush(n, oval))
def opened(mask, n, oval=False): return cv2.morphologyEx(_bytes(mask), cv2.MORPH_OPEN, _brush(n, oval))
def big_parts(mask, least, **how):
    """The connected parts of a mask that are more than `least` pixels large."""
    _, lb, st, _ = cv2.connectedComponentsWithStats(_bytes(mask), **how); keep = st[:, 4] > least; keep[0] = False; return keep[lb]
def biggest_part(mask): _, lb, st, _ = cv2.connectedComponentsWithStats(_bytes(mask)); return lb == 1+np.argmax(st[1:, 4])
def carry(values, known, far=False):
    """Every spot takes the value of the nearest one that is known. far: also give back how far away that is, in pixels."""
    dist, lb = cv2.distanceTransformWithLabels((known == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); at = known > 0
    table = np.zeros((lb.max()+1,)+values.shape[2:], values.dtype); table[lb[at]] = values[at]; return (table[lb], dist) if far else table[lb]
def grey(bgr): return cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
def lean(g, sig):
    """Which way the paint runs at every spot (radians, y down): fine gradients point across a stroke."""
    a, b = cv2.Scharr(g, cv2.CV_32F, 1, 0), cv2.Scharr(g, cv2.CV_32F, 0, 1); A, D, O = [soften(q, sig) for q in (a*a, b*b, a*b)]; return .5*np.arctan2(2*O, A-D)+np.pi/2
def heading(az, el): return np.stack([np.cos(el)*np.sin(az), np.sin(el), np.cos(el)*np.cos(az)], -1)      # unit direction: az round to the right, el up (radians)
def save_jpg(file, im, quality): cv2.imwrite(file, im, [cv2.IMWRITE_JPEG_QUALITY, quality])
def save_webp(file, im, quality, method=5, exact=True, **how): Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA if im.shape[2] == 4 else cv2.COLOR_BGR2RGB)).save(file, quality=quality, method=method, exact=exact, **how)
def lab_of(bgr): return cv2.cvtColor(bgr.astype(np.float32)/255, cv2.COLOR_BGR2LAB)      # L 0..100, a (green-red), b (blue-yellow)


@njit(cache=True)
def _grow(img, th, C, sx, sy, a, maxL, maxW, thr, turn):
    """How far a stroke of one colour runs from a seed: along it both ways, then across it both ways."""
    H, W = th.shape; ca, sa = np.cos(a), np.sin(a); c = np.zeros(3, np.float32); n = 0
    for i in range(-3, 4):
        x = int(sx+ca*i); y = int(sy+sa*i)
        if 0 <= x < W and 0 <= y < H: c += img[y, x]; n += 1
    c /= n; k = C[int(sy), int(sx)]; ext = np.zeros(4)
    for side in range(4):
        dx, dy = ((ca, sa), (-ca, -sa), (-sa, ca), (sa, -ca))[side]
        lim = maxL if side < 2 else maxW; bad = 0; r = 1.
        ox, oy = (-sa, ca) if side < 2 else (ca, sa); half = 1.5 if side < 2 else max(2., .3*min(ext[0], ext[1]))
        while r < lim:
            e = 0.; m = 0; out = False
            for q in range(-2, 3):
                x = int(sx+dx*r+ox*half*q/2); y = int(sy+dy*r+oy*half*q/2)
                if x < 0 or y < 0 or x >= W or y >= H: out = True; break
                if C[y, x] != k: out = True; break
                d = img[y, x]-c; e += np.sqrt(d[0]**2*.7+d[1]**2+d[2]**2); m += 1
            if out: break
            if e/m > thr: bad += 1
            else: bad = 0
            if side < 2:
                x = int(sx+dx*r); y = int(sy+dy*r)
                if abs(np.sin(th[y, x]-a)) > turn: bad += 1
            if bad > 3: break
            r += 1.
        ext[side] = max(1., r-bad)
    return ext, c


def cached(*fields):
    """Slow steps are kept in build/cache and only run again when the picture, the labels or the settings change."""
    def wrap(fn):
        @functools.wraps(fn)
        def run(s, *a, **k):
            h = hashlib.md5(fn.__name__.encode()); feed = lambda o: [feed(i) for i in o] if isinstance(o, (list, tuple)) else [feed(i) for i in sorted(o.items())] if isinstance(o, dict) else h.update(np.ascontiguousarray(o).tobytes() if isinstance(o, np.ndarray) else repr(o).encode())
            feed([s.big, s.cls, s.patched, list(s.full.shape), s.cand if fn.__name__ == "library" else 0, a, k]); f = f"{s.build}/cache/{fn.__name__}-{h.hexdigest()}.pkl"; os.makedirs(os.path.dirname(f), exist_ok=True)
            if os.path.exists(f): got, out = pickle.load(open(f, "rb")); s.__dict__.update(got); print(fn.__name__, "kept from last time"); return out
            out = fn(s, *a, **k); [os.remove(f"{s.build}/cache/{o}") for o in sorted((o for o in os.listdir(f"{s.build}/cache") if o.startswith(fn.__name__+"-")), key=lambda o: os.path.getmtime(f"{s.build}/cache/{o}"))[:-5]]; pickle.dump(({n: getattr(s, n) for n in fields}, out), open(f, "wb"), protocol=4); return out
        return run
    return wrap


class Painting:
    """p = Painting("garden", "basel.jpg", crop=(.01, .02, .99, .98), hor=300, hw=2.4, eye=1.6)

    crop: left, top, right, bottom as fractions of the scan: cut off frame, bare canvas edge, print margin. Or four corners [(x, y) * 4] in scan
    pixels, clockwise from top left, if it needs squaring up. hor: row of the painter's eye level (the horizon). hw: half the hung width in metres.
    eye: height of the painter's eye above the ground in the world's metres.
    """
    def __init__(s, name, scan, crop=(0, 0, 1, 1), hor=None, hw=2.4, eye=1.6, longest=4096, adjust=None):
        s.name, s.dir = name, f"{ROOT}/paintings/{name}"; s.build, s.web = f"{s.dir}/build", f"{ROOT}/web/worlds/{name}"; [os.makedirs(d, exist_ok=True) for d in (s.build, s.web)]
        im = cv2.imread(scan if os.path.isabs(scan) else f"{s.dir}/source/{scan}"); assert im is not None, scan; h, w = im.shape[:2]
        if np.ndim(crop) == 2:
            q = np.float32(crop); W2 = int((np.linalg.norm(q[1]-q[0])+np.linalg.norm(q[2]-q[3]))/2); H2 = int((np.linalg.norm(q[3]-q[0])+np.linalg.norm(q[2]-q[1]))/2)
            im = cv2.warpPerspective(im, cv2.getPerspectiveTransform(q, np.float32([[0, 0], [W2, 0], [W2, H2], [0, H2]])), (W2, H2), flags=cv2.INTER_AREA)
        else: im = im[int(h*crop[1]):int(h*crop[3]), int(w*crop[0]):int(w*crop[2])]
        if im.shape[1] > 9000: im = scaled(im, 9000/im.shape[1])
        if adjust: im = adjust(im)                               # e.g. to correct a scan's colour cast
        s.full = im; h, w = im.shape[:2]; k = min(1, longest/max(h, w)); s.big = scaled(im, (round(w*k), round(h*k))) if k < 1 else im.copy()
        s.W, s.H = 1600, round(1600*h/w); s.K = s.big.shape[1]/1600; s.hor, s.hw, s.eye = float(hor if hor is not None else s.H*.45), hw, eye; s.refresh()
        s.F = 1600*3.2/(2*hw); s.k = eye/1.6; s.ZC = 3.2*s.k; s.cls = np.ones((s.H, s.W), np.uint8); s.patched = np.zeros((s.H, s.W), np.uint8); s.sprites = []; s.extra = {}
        lowest = 1.6-(s.H-s.hor)/s.F*3.2; print(f"{name}: {s.W} x {s.H}, scan {w} x {h}, picture bottom {lowest:.2f} m, top {1.6+s.hor/s.F*3.2:.2f} m above the gallery floor")
        if lowest < .1: print(f"  !! the picture would hang below the floor. hw may be at most {1.48*800/(s.H-s.hor):.2f} with this horizon")
    def refresh(s): s.small = scaled(s.big, (s.W, s.H))
    def save(s, name, img): cv2.imwrite(f"{s.build}/{name}", img)

    # ---------- labelling ----------
    def poly(s, v, *polygons):
        """Label everything inside each polygon as kind v. 1 sky, 2 crop, 3 path, 4 grass, 5 bushes, 6 and up your own."""
        for pts in polygons: cv2.fillPoly(s.cls, [np.array(pts, np.int32)], int(v))
    def show_labels(s, name="labels.png"):
        col = cv2.applyColorMap((np.arange(256)*47 % 256).astype(np.uint8).reshape(-1, 1), cv2.COLORMAP_HSV)[:, 0]; v = cv2.addWeighted(s.small, .55, col[s.cls], .45, 0); s.save(name, np.vstack([v, s.small]) if s.W > s.H else np.hstack([v, s.small]))
    def show_library(s, size=.42):
        al = s.atlas_img[..., 3:]/255.; s.save("library.png", scaled((128*(1-al)+s.atlas_img[..., :3]*al).astype(np.uint8), size))
    def spot(s, x, y):
        """Row and column of these places in a 1600-wide array; what lies beside the picture goes to its edge."""
        return np.clip(y, 0, s.H-1).astype(int), np.clip(x, 0, s.W-1).astype(int)
    def grid(s, name="grid.png", step=100, box=None):
        """The painting with a labelled grid, for reading off coordinates. box = (x0, y0, x1, y1) enlarges a part."""
        x0, y0, x1, y1 = box or (0, 0, s.W, s.H); f = 1600/(x1-x0); K = s.K; v = scaled(s.big[int(y0*K):int(y1*K), int(x0*K):int(x1*K)], (1600, round((y1-y0)*f)))
        for x in range(int(np.ceil(x0/step)*step), int(x1)+1, step): X = int((x-x0)*f); cv2.line(v, (X, 0), (X, v.shape[0]), (255, 255, 255), 1); cv2.putText(v, str(x), (X+3, 14), 0, .45, (0, 0, 0), 3); cv2.putText(v, str(x), (X+3, 14), 0, .45, (255, 255, 255), 1)
        for y in range(int(np.ceil(y0/step)*step), int(y1)+1, step): Y = int((y-y0)*f); cv2.line(v, (0, Y), (1600, Y), (255, 255, 255), 1); cv2.putText(v, str(y), (3, Y-4), 0, .45, (0, 0, 0), 3); cv2.putText(v, str(y), (3, Y-4), 0, .45, (255, 255, 255), 1)
        s.save(name, v)

    # ---------- lifting things off the canvas ----------
    def heal(s, mask, patch=26, tries=260, reach=260, same_kind=True, seed=1):
        """Paint over the masked part (1600-wide mask, 1 = remove) with real paint copied from the best-matching spots nearby, a stroke-sized patch at a time."""
        K = s.K; m = scaled_hard(dilate(mask.astype(np.uint8), 5), (s.big.shape[1], s.big.shape[0])) > 0
        s.patched |= dilate(mask.astype(np.uint8), 9); todo = m.copy(); P = int(patch*K/2); H, W = m.shape; rng = np.random.default_rng(seed); im = s.big; cls = s.cls; f = 4
        yy, xx = np.mgrid[-P:P, -P:P]; feather = np.clip((P-np.maximum(np.abs(yy), np.abs(xx)))/(P*.35), 0, 1).astype(np.float32); bad = m.copy()
        while True:
            t = scaled_hard(todo.astype(np.uint8), (W//f, H//f)); edge = dilate(1-t, 3) & t; ys, xs = np.where(edge)
            if len(ys) == 0: break
            known = cv2.boxFilter((1-t).astype(np.float32), -1, (2*P//f, 2*P//f)); order = np.argsort(-known[ys, xs]+rng.random(len(ys))*.05)[:max(1, len(ys)//40)]; done = []
            for i in order:
                cy, cx = int(np.clip(ys[i]*f, P, H-P-1)), int(np.clip(xs[i]*f, P, W-P-1))
                if any(abs(cy-a) < P and abs(cx-b) < P for a, b in done): continue
                done.append((cy, cx)); sl = np.s_[cy-P:cy+P, cx-P:cx+P]; ok = ~todo[sl]; tgt = im[sl].astype(np.float32); okf = ok[::f, ::f]; kind = cls[min(s.H-1, int(cy/K)), min(s.W-1, int(cx/K))]; best = (1e18, None); R = reach*K
                for _ in range(tries):
                    y, x = int(cy+rng.normal(0, R*.35)), int(cx+rng.normal(0, R))
                    if not (P <= y < H-P and P <= x < W-P) or bad[y-P:y+P:f, x-P:x+P:f].any() or (same_kind and cls[min(s.H-1, int(y/K)), min(s.W-1, int(x/K))] != kind): continue
                    d = np.abs(im[y-P:y+P:f, x-P:x+P:f].astype(np.float32)-tgt[::f, ::f]).sum(2); e = d[okf].mean() if okf.any() else 0; e += .01*abs(y-cy)
                    if e < best[0]: best = (e, (y, x))
                if best[1] is None: todo[sl] = False; continue                  # nothing like it nearby: leave what was there
                y, x = best[1]; al = np.where(ok, feather*m[sl], 1.)[..., None]; im[sl] = (tgt*(1-al)+im[y-P:y+P, x-P:x+P]*al).astype(np.uint8); todo[sl] = False
        s.refresh()
    def lift(s, mask, box=None, push=2):
        """Cut something out as a sprite (a bird, a person, a boat) before healing the hole. mask: 1600-wide, 1 = the thing. Returns the sprite's number."""
        ys, xs = np.where(mask); x0, y0, x1, y1 = box or (max(0, xs.min()-3), max(0, ys.min()-3), min(s.W, xs.max()+4), min(s.H, ys.max()+4)); fk = s.full.shape[1]/1600; f = min(fk, 1100/max(x1-x0, y1-y0))
        w, h = round((x1-x0)*f), round((y1-y0)*f); pc = scaled(s.full[int(y0*fk):int(y1*fk), int(x0*fk):int(x1*fk)], (w, h)); m = cv2.resize(mask[y0:y1, x0:x1].astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) > .5
        core = cv2.erode(m.astype(np.uint8), np.ones((2*push+1,)*2, np.uint8)); core = core if core.sum() > 20 else m.astype(np.uint8)
        rgb = carry(pc, core); a = soften(m.astype(np.float32), 1.2); s.sprites.append(dict(img=np.dstack([rgb, enc(a)]), box=[float(v) for v in (x0, y0, x1, y1)])); return len(s.sprites)-1

    # ---------- finding strokes ----------
    def _analyse(s, S, sig):
        key = (S, sig, int(s.big[::64, ::64].sum()), int(s.cls[::8, ::8].astype(int).sum()))
        if getattr(s, "_key", None) == key: return
        s._key, s.S = key, S; WW, HH = s.W*S, s.H*S; im = scaled(s.big, (WW, HH)); lab = lab_of(im); s.C = scaled_hard(s.cls, (WW, HH)); jxx = jyy = jxy = 0
        for ch, wt in ((0, 1.), (1, .5), (2, .5)): g = soften(lab[..., ch], 1.2); a, b = cv2.Scharr(g, cv2.CV_32F, 1, 0), cv2.Scharr(g, cv2.CV_32F, 0, 1); jxx, jyy, jxy = jxx+wt*a*a, jyy+wt*b*b, jxy+wt*a*b   # bristle marks run along a stroke, so fine gradients point across it
        A, D, O = [soften(j, sig) for j in (jxx, jyy, jxy)]; s.th = (.5*np.arctan2(2*O, A-D)+np.pi/2).astype(np.float32); s.co = (np.sqrt((A-D)**2+4*O*O)/(A+D+1e-6)).astype(np.float32)
        s.sm = cv2.bilateralFilter(soften(lab, 1.0), 9, 12, 5)
    @cached("strokes")
    def find_strokes(s, layers=((30, 200, 56, 60, 24), (17, 150, 30, 36, 13), (12, 90, 17, 26, 9)), S=2, sig=9., size=1., angle=None, seed=1, thin_top=.72):
        """Cover the painting with strokes that follow its brushwork. Each layer: spacing, longest, widest, shortest (all in 1/S px), colour tolerance.
        size scales them all: below 1 for fine work such as dots, above 1 for broad planes. angle: a 1600-wide array of directions (radians, y down) to use instead of the measured ones.
        Returns an array of [x, y, angle, length, width, kind, layer] in 1600-wide pixels."""
        s._analyse(S, sig); HH, WW = s.th.shape; rng = np.random.default_rng(seed); out = []; th = s.th if angle is None else scaled_hard(angle.astype(np.float32), (WW, HH))
        for lid, (step, maxL, maxW, minL, thr) in enumerate(layers):
            step, maxL, maxW, minL = [v*size for v in (step, maxL, maxW, minL)]
            for y in np.arange(step/2, HH, step):
                for x in np.arange(step/2, WW, step):
                    sx, sy = np.clip(x+rng.uniform(-.5, .5)*step, 4, WW-5), np.clip(y+rng.uniform(-.5, .5)*step, 4, HH-5); a = float(th[int(sy), int(sx)])
                    e, c = _grow(s.sm, th, s.C, sx, sy, a, maxL/2*1.4, maxW/2*1.6, thr, .6); L = min(max(e[0]+e[1], minL), maxL); wd = min(max(e[2]+e[3], minL*.28), maxW, L*.6)
                    mx, my = np.clip((e[0]-e[1])/2, -L*.35, L*.35), np.clip((e[2]-e[3])/2, -wd*.35, wd*.35); cx, cy = sx+np.cos(a)*mx-np.sin(a)*my, sy+np.sin(a)*mx+np.cos(a)*my
                    out.append((cx/S, cy/S, a, L/S*1.12, wd/S*1.25, s.C[int(sy), int(sx)], lid))
        st = np.array(out, np.float32); st = st[(st[:, 6] < len(layers)-1) | (rng.random(len(st)) < thin_top)]; print("canvas strokes", len(st)); s.strokes = st; return st
    @cached("cand", "cand_at")
    def candidates(s, n=90000, S=2, sig=9., min_len=36, max_len=170, max_wid=22, aspect=(2.6, 11), coherence=.35, thr=10., seed=1):
        """Strokes that stand out clearly enough to be cut out and reused. Returns a dict of arrays to choose groups by:
        x, y (1600-wide), kind, L, a, b (colour: lightness 0..100, green-red, blue-yellow), ang (degrees: 0 level, 90 upright, below 90 leaning right as you look at it), len, wid, score."""
        s._analyse(S, sig); s.cand_at = (S, sig); HH, WW = s.th.shape; rng = np.random.default_rng(seed); pt = scaled_hard(s.patched, (WW, HH)); cand = []
        for _ in range(n):
            sx, sy = rng.uniform(20, WW-20), rng.uniform(20, HH-20); ix, iy = int(sx), int(sy)
            if s.co[iy, ix] < coherence or pt[iy, ix]: continue
            a = float(s.th[iy, ix]); e, c = _grow(s.sm, s.th, s.C, sx, sy, a, max_len, max_wid, thr, .42); L, wd = e[0]+e[1], e[2]+e[3]
            if L < min_len or wd < 6 or not aspect[0] < L/wd < aspect[1]: continue
            cx, cy = sx+np.cos(a)*(e[0]-e[1])/2-np.sin(a)*(e[2]-e[3])/2, sy+np.sin(a)*(e[0]-e[1])/2+np.cos(a)*(e[2]-e[3])/2
            if not (30 < cx < WW-30 and 30 < cy < HH-30): continue
            con = 0; ok = True
            for d in (-1, 1):
                t = np.linspace(-.35, .35, 9)*L; px, py = np.clip(cx-np.sin(a)*d*(wd/2+4)+np.cos(a)*t, 0, WW-1).astype(int), np.clip(cy+np.cos(a)*d*(wd/2+4)+np.sin(a)*t, 0, HH-1).astype(int)
                ok &= not pt[py, px].any(); con += min(np.linalg.norm(s.sm[py, px]-c, axis=1).mean(), 30)
            if ok: cand.append((cx, cy, a, L, wd, con*np.sqrt(L*wd)*s.co[iy, ix], *c))
        q = np.array(cand, np.float32); s.cand = q; kind = s.C[q[:, 1].astype(int), q[:, 0].astype(int)]; print("candidates", len(q))
        return dict(x=q[:, 0]/S, y=q[:, 1]/S, kind=kind, L=q[:, 6], a=q[:, 7], b=q[:, 8], ang=(-np.degrees(q[:, 2])) % 180, len=q[:, 3]/S, wid=q[:, 4]/S, score=q[:, 5])
    def _cut(s, i, CW, CH):
        cx, cy, a, L, wd = s.cand[i, :5]; f = s.full.shape[1]/1600/s.S; L2, W2 = L*1.2*f, wd*1.9*f; sc = min(CW/L2, CH/W2); dw, dh = max(8, int(L2*sc)//2*2), max(6, int(W2*sc)//2*2)
        M = np.array([[np.cos(a)/sc, -np.sin(a)/sc, 0], [np.sin(a)/sc, np.cos(a)/sc, 0]], np.float32); M[:, 2] = np.array([cx*f, cy*f])-M[:, :2]@np.array([dw/2, dh/2])
        patch = cv2.warpAffine(s.full, M, (dw, dh), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT); pl = lab_of(soften(patch, 1.6)); yy, xx = np.mgrid[0:dh, 0:dw]; u, v = (xx+.5)/dw*2-1, (yy+.5)/dh*2-1
        core = (np.abs(u) < .7) & (np.abs(v) < .3); mc = np.median(pl[core], axis=0); sd = np.linalg.norm(pl[core]-mc, axis=1).mean(); dE = np.sqrt(.55*(pl[..., 0]-mc[0])**2+(pl[..., 1]-mc[1])**2+(pl[..., 2]-mc[2])**2)
        m = closed(dE < max(9, 1.6*sd), (5, 13), oval=True) | core.astype(np.uint8); m = opened(m, 9, oval=True)
        _, lb = cv2.connectedComponents(m)
        if lb[dh//2, dw//2] == 0: return None
        m = (lb == lb[dh//2, dw//2]).astype(np.uint8); cont, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = np.zeros_like(m); cv2.drawContours(m, cont, -1, 1, -1); touch = (m[2].mean()+m[-3].mean())/2+.5*(m[:, 2].mean()+m[:, -3].mean())/2
        k = np.random.default_rng(int(i)); nz = soften(k.normal(size=(dh, 1)).astype(np.float32), 2.2)[:, 0]; nz /= np.abs(nz).max()+1e-6                       # ragged, brush-shaped ends in place of straight cuts
        ends, sides = 1-np.abs(u)-.05-.05*nz[:, None]*np.sign(u)-.10*np.abs(v)**3, 1-np.abs(v)-.04-.05*np.sin(u*7+i)*.5; al = soften(m.astype(np.float32), 1.4)*np.clip(ends/.025, 0, 1)*np.clip(sides/.08, 0, 1)
        area = m.mean(); wid = m.sum()/max(1, m.any(0).sum()); ring = (dilate(m, 9)-m) > 0; con = min(dE[ring].mean() if ring.any() else 0, 26)
        q = con/(4+sd)*(1-min(touch, 1))**2*min(m.any(0).sum()/max(wid, 1)/5, 1.25)*(.4+.6*min(s.co[int(cy), int(cx)]/.7, 1)); return patch, m, al, q if .28 < area < .9 else q*.3
    @cached("atlas_img", "atlas")
    def library(s, groups, cell=(512, 80), cols=8, calm=("sky",), apart=22, look_at=600):
        """Cut the stroke library. groups: {name: (mask over the candidates, how many)}. At most 512 strokes in all; 300-450 is plenty. The best-looking of each group are kept.
        Names become G_<name> in the shaders and group names for Brush. Groups whose name starts with one of `calm` have pinprick glints of varnish removed."""
        s._analyse(*s.cand_at); CW, CH = cell; rows = -(-sum(n for _, n in groups.values())//cols); atlas = np.zeros((rows*CH, cols*CW, 4), np.uint8); info, ranges, at = [], {}, 0; assert rows*cols <= 520, "too many strokes"
        for name, (mask, want) in groups.items():
            idx = np.where(mask)[0]; idx = idx[np.argsort(-s.cand[idx, 5])][:look_at]; scored = sorted(((r[3], int(i)) for i in idx for r in [s._cut(i, CW, CH)] if r is not None), reverse=True); got, first = [], at
            for q, i in scored:
                if len(got) >= want: break
                if any(np.hypot(*(s.cand[i, :2]-s.cand[j, :2])) < apart for j in got): continue
                patch, m, al, _ = s._cut(i, CW, CH); dh, dw = m.shape; er = erode(m, 3); er = er if er.any() else m          # carry the stroke's own colour past its edge, so filtering never picks up a neighbour
                rgb = carry(patch, er)
                if name.startswith(tuple(calm)): med = cv2.medianBlur(rgb, 9); gl = dilate((rgb.max(2).astype(int)-med.max(2)) > 26, 3) > 0; rgb = np.where(gl[..., None], med, rgb)
                r, c = divmod(at, cols); x0, y0 = c*CW, r*CH; atlas[y0:y0+CH, x0:x0+CW, :3] = cv2.copyMakeBorder(rgb, 0, CH-dh, 0, CW-dw, cv2.BORDER_REPLICATE); atlas[y0:y0+dh, x0:x0+dw, 3] = enc(al)
                info.append([x0, y0, dw, dh, *[round(float(t), 1) for t in patch[m > 0].mean(0)[::-1]], round(float(s.cand[i, 3]), 1), round(float(s.cand[i, 4]), 1)]); got.append(i); at += 1
            ranges[name] = [first, at-first]; print(f"  {name}: {at-first} of {want} wanted, {len(idx)} candidates"); assert at > first, f"no strokes for group {name}"
        s.atlas_img, s.atlas = atlas, dict(size=[cols*CW, rows*CH], ranges=ranges, strokes=info); s.show_library()

    # ---------- from picture to place ----------
    def ray(s, x, y): """Picture point -> direction (dx, dy) per metre of depth.""" ; return (np.asarray(x, float)-800)/s.F, (s.hor-np.asarray(y, float))/s.F
    def at(s, x, y, z): dx, dy = s.ray(x, y); return dx*z, s.eye+dy*z, z*np.ones_like(dx)                   # the world point seen at (x, y), z metres away
    def px(s, X, Y, Z): return 800+np.asarray(X)/Z*s.F, s.hor-(np.asarray(Y)-s.eye)/Z*s.F                  # where a world point falls in the picture
    def ground_z(s, x, y, far=100., level=0.): dy = s.ray(x, y)[1]; return np.where(dy < -1e-4, np.minimum((s.eye-level)/np.maximum(-dy, 1e-4), far), far)      # depth of flat ground seen at (x, y)
    def march(s, x, y, surface, near=None, far=100., step=1.006):
        """Depth at which each line of sight first dips below surface(X, Z) -> height. For crops, hills, uneven ground."""
        dx, dy = s.ray(x, y); z = np.full(len(dx), float(far)); hit = np.zeros(len(dx), bool); zz = near or s.ZC*1.06
        while zz < far: new = ~hit & (s.eye+dy*zz <= surface(dx*zz, np.full(len(dx), zz))); z[new] = zz; hit |= new; zz *= step
        return z
    def canvas(s, z, kind=None, strokes=None):
        """Write canvas.bin.json: every canvas stroke with its depth z in metres (sky: about 200). z and kind are arrays, one per stroke."""
        st = s.strokes if strokes is None else strokes; kind = st[:, 5].astype(int) if kind is None else np.asarray(kind, int); z = np.clip(np.nan_to_num(z, nan=100.), .1, 800); order = range(len(st))
        rows = [[int(st[i, 0]*10), int(st[i, 1]*10), int((st[i, 2] % np.pi)*1000), int(st[i, 3]*10), int(st[i, 4]*10), int(z[i]*100), int(kind[i]), int(st[i, 6])] for i in order]
        write_strokes(f"{s.web}/canvas.bin", rows); s.z = z
        dm = np.zeros((s.H, s.W), np.float32); top = st[:, 6] == min(1, st[:, 6].max()); [cv2.circle(dm, (int(a[0]), int(a[1])), 9, float(np.log(d)), -1) for a, d in zip(st[top], z[top])]
        lo, hi = np.log(max(z.min(), .5)), np.log(max(z[z < 190].max() if (z < 190).any() else 200, 2)); s.save("depth.png", cv2.applyColorMap(enc(dm, lo, hi), cv2.COLORMAP_TURBO)); print("depth by kind", {int(k): [round(float(q), 1) for q in np.percentile(z[kind == k], [0, 25, 50, 75, 100])] for k in np.unique(kind)})

    def behind(s, mask, depth, kinds=None, groups=None, spread=12, gap=7., size=1.):
        """What stands hidden behind something in front, so that no hole opens up when the viewer moves round it. Call once per thing in front (or group of things at one depth), before export().
        mask: 1600-wide, 1 = the thing in front. depth(x, y, kind) -> metres, for the things behind. kinds: 1600-wide labels of what is behind (default: carried across from left and right along each row).
        groups: {kind: [library group names]} to choose strokes from (default: any). The strokes go into scene.json and the engine lays them by itself."""
        m = mask.astype(bool); lab = np.where(m, 0, s.cls)
        if kinds is None:
            kinds = s.cls.copy()
            for y in np.where(m.any(1))[0]:
                ok = np.where(~m[y])[0]
                if len(ok): i = np.where(m[y])[0]; j = np.clip(np.searchsorted(ok, i), 0, len(ok)-1); l = ok[np.maximum(j-1, 0)]; r = ok[j]; kinds[y, i] = s.cls[y, np.where(np.abs(i-l) <= np.abs(r-i), l, r)]
        t = copy.copy(s); t.big, t.K, t.cls, t.patched = s.small.copy(), 1., kinds.astype(np.uint8), s.patched.copy(); t.heal(m, patch=30, tries=120); im = t.small; th = lean(grey(im), 7)
        soft = soften(im, 2.2); wide = cv2.dilate(m.astype(np.uint8), np.ones((2*spread+1,)*2, np.uint8)) > 0; rng = np.random.default_rng(5); gap *= size; xs, ys = [v.ravel() for v in np.meshgrid(np.arange(gap/2, s.W, gap), np.arange(gap/2, s.H, gap))]
        xs, ys = np.clip(xs+rng.uniform(-.5, .5, len(xs))*gap, 1, s.W-2), np.clip(ys+rng.uniform(-.5, .5, len(ys))*gap, 1, s.H-2); i, j = ys.astype(int), xs.astype(int); ok = wide[i, j]; xs, ys, i, j = xs[ok], ys[ok], i[ok], j[ok]; kd = kinds[i, j]; z = np.asarray(depth(xs, ys, kd), float)*np.ones(len(xs))*1.02; L = rng.uniform(22, 40, len(xs))*size
        if not hasattr(s, "hid"): s.hid = dict(groups={}, rows=[])
        s.hid["groups"].update({int(k): list(v) for k, v in (groups or {}).items()}); s.hid["rows"] += [[round(float(x), 1), round(float(y), 1), round(float(q), 3), round(float(l), 1), round(float(d), 2), *[int(v) for v in soft[a, b][::-1]], int(k)] for x, y, q, l, d, a, b, k in zip(xs, ys, th[i, j], L, z, i, j, kd)]; s.save(f"behind{len(s.hid['rows'])}.png", im); print("strokes laid behind", len(xs)); return im

    # ---------- sky ----------
    PW, PH, EL0, EL1 = 1024, 256, -6., 90.
    def sky_dirs(s):
        """Direction of every pixel of sky.png's top half: azimuth and elevation in radians (0 azimuth = straight into the picture, positive = right)."""
        az, el = np.meshgrid(np.radians((np.arange(s.PW)+.5)/s.PW*360-180), np.radians(s.EL1-(np.arange(s.PH)+.5)/s.PH*(s.EL1-s.EL0))); return az, el
    def noise3(s, p, f, k=0, seed=11): g = np.random.default_rng(seed+k).normal(size=(48, 48, 48)).astype(np.float32); return map_coordinates(gaussian_filter(g, .8, mode="wrap")*2.2, [(p[..., i]*f*(1. if i != 1 else 1.35)+17.3*(i+1)) for i in range(3)], order=3, mode="grid-wrap")
    def wander(s, p, f, k=0): return np.stack([s.noise3(p, f, k+i) for i in range(3)], -1)
    def sky(s, tone=((-6, .8), (4, .74), (12, .5), (30, .36), (60, .25), (90, .17)), wobble=((-6, .13), (5, .25), (25, .29), (90, .25)), scale=1., warp=.34, blur=7, colour=None, angle=None, hold=42., mask=None, stroke_kind=1, low_fill=True):
        """Write sky.png: the painter's sky carried on all the way round and up to the zenith.
        tone: (elevation in degrees, how light: 0 = the darkest colours in the sky, 1 = the lightest). wobble: how much bands of cloud vary that. scale: size of the clouds.
        colour(az, el) -> BGR array and angle(az, el) -> stroke angle (radians, anticlockwise from level) replace the invented part. hold: how far (in pixels, 1/2.8 degree) the painting's own colours reach outwards."""
        AZ, EL = s.sky_dirs(); D = heading(AZ, EL); eld = np.degrees(EL); W, H, F = s.W, s.H, s.F; sky = (s.cls == stroke_kind) if mask is None else mask.astype(bool); fill = s.small.copy(); low = np.array([np.where(sky[:, x])[0].max() if sky[:, x].any() else 0 for x in range(W)])
        if low_fill:
            for x in range(W):
                if low[x] > 12: fill[low[x]-9:, x] = np.median(fill[max(low[x]-34, 0):low[x]-10, max(x-14, 0):x+15].reshape(-1, 3), axis=0) if low[x] > 20 else fill[low[x]//2, x]
        bl = soften(fill, blur); sl = lab_of(bl)[..., 0]; pal0 = bl[sky][np.argsort(sl[sky])]; srt = np.sort(sl[sky]); ns = len(pal0); w = max(4, ns//100)
        def vivid(q): sat = q.max(1).astype(int)-q.min(1); return q[sat >= np.median(sat)].mean(0)
        pal = cv2.GaussianBlur(np.array([vivid(pal0[int(i*(ns-w)/255):int(i*(ns-w)/255)+w]) for i in range(256)]), (1, 9), 0); rank = np.searchsorted(srt, sl)/ns
        with np.errstate(all="ignore"): u, v = 800+D[..., 0]/D[..., 2]*F, s.hor-D[..., 1]/D[..., 2]*F
        lowest = int(np.percentile(low, 90)); inf = (D[..., 2] > .2) & (u >= 0) & (u < W-1) & (v >= 0) & (v < min(H-1, s.hor+100)); ui, vi = np.clip(np.nan_to_num(u), 0, W-1).astype(np.float32), np.clip(np.nan_to_num(v), 0, max(lowest, 2)).astype(np.float32)
        warpv = s.wander(D, 1.7/scale); P = D+warp*warpv; field = .62*s.noise3(P, 2.6/scale, 0)+.42*s.noise3(P, 6./scale, 1)+.26*s.noise3(P, 13/scale, 2); field /= field.std()
        syn = np.interp(eld, *zip(*tone))+field*np.interp(eld, *zip(*wobble)); s.sky_field = field
        if inf.any():
            pr = cv2.remap(rank.astype(np.float32), ui, vi, cv2.INTER_LINEAR); out, dist = carry((gaussian_filter(np.where(inf, pr-syn, 0), 9)/np.maximum(gaussian_filter(inf.astype(np.float32), 9), .05)).astype(np.float32), inf, far=True)
            R = np.clip(np.where(inf, pr, syn+gaussian_filter(out*np.exp(-(dist/hold)**1.5), 5)), 0, 1)
        else: R = np.clip(syn, 0, 1); dist = np.full(syn.shape, 1e3)
        col = pal[(R*255).astype(int)]; own = np.stack([cv2.remap(bl[..., c].astype(np.float32), ui, vi, cv2.INTER_LINEAR) for c in range(3)], -1)
        if colour is not None:
            c2 = np.asarray(colour(AZ, EL), float); wt = np.exp(-(dist/hold)**1.5)[..., None] if inf.any() else 0
            if inf.any(): e = carry(own, inf); near = gaussian_filter(e, (5, 5, 0)); col = c2*(1-wt)+near*wt
            else: col = c2
        col[inf] = own[inf]; f2 = gaussian_filter(np.hstack([field]*3)+.55*np.radians(np.hstack([eld]*3))*-.6, 5); gy, gx = np.gradient(f2); gx /= np.maximum(np.cos(np.hstack([EL]*3)), .25); th = np.arctan2(-gy, gx)[:, s.PW:2*s.PW]+np.pi/2      # strokes run along the bands of light and dark
        if angle is not None: th = angle(AZ, EL)*np.ones_like(AZ)
        pth = -lean(grey(s.small), 12); c2, s2 = np.cos(2*th), np.sin(2*th)
        if inf.any():
            wt = np.where(inf, 1, np.exp(-dist/20.)); q = [carry(cv2.remap(t(2*pth).astype(np.float32), ui, vi, cv2.INTER_LINEAR), inf) for t in (np.cos, np.sin)]; c2, s2 = c2*(1-wt)+q[0]*wt, s2*(1-wt)+q[1]*wt
        m = np.hypot(c2, s2)+1e-6; cv2.imwrite(f"{s.web}/sky.png", np.vstack([np.clip(col, 0, 255).astype(np.uint8), np.dstack([np.zeros_like(s2, np.uint8), enc(s2/m, -1, 1), enc(c2/m, -1, 1)])]))

    # ---------- writing it all out ----------
    def export(s, quality=84, atlas_quality=84, scene=None, thumb=None):
        """Write painting.jpg, flat.jpg, strokes.webp, sprites.webp (if anything was lifted) and scene.json into web/worlds/<name>/."""
        save_jpg(f"{s.web}/painting.jpg", s.big, quality); whole = s.full if thumb is None else thumb; k = 1280/max(whole.shape[:2]); save_jpg(f"{s.web}/flat.jpg", scaled(whole, k), 85)
        out = dict(horizon=s.hor, height=s.H, hw=s.hw, eye=s.eye, **(scene or {}))
        if hasattr(s, "hid"): out["behind"] = s.hid
        if hasattr(s, "atlas"): save_webp(f"{s.web}/strokes.webp", s.atlas_img, atlas_quality); out["atlas"] = s.atlas
        if s.sprites:                                          # pack the cut-outs into one sheet; scene.sprites gives each one's place in the painting and in the sheet
            order = sorted(range(len(s.sprites)), key=lambda i: -s.sprites[i]["img"].shape[0]); SW = max(1024, max(q["img"].shape[1] for q in s.sprites)+4); area = sum((q["img"].shape[0]+4)*(q["img"].shape[1]+4) for q in s.sprites)
            while SW < 4096 and SW*SW < area*1.15: SW *= 2
            x = y = row = 0; pos = {}
            for i in order:
                h, w = s.sprites[i]["img"].shape[:2]
                if x+w+4 > SW: x, y, row = 0, y+row, 0
                pos[i] = (x+2, y+2); x += w+4; row = max(row, h+4)
            SH = -(-(y+row)//4)*4; sheet = np.zeros((SH, SW, 4), np.uint8); out["sprites"] = []
            for i, q in enumerate(s.sprites): (px, py), (h, w) = pos[i], q["img"].shape[:2]; sheet[py:py+h, px:px+w] = q["img"]; out["sprites"].append(dict(box=[round(v, 1) for v in q["box"]], uv=[round(v, 6) for v in (px/SW, py/SH, (px+w)/SW, (py+h)/SH)]))
            save_webp(f"{s.web}/sprites.webp", sheet, 92); print("sprite sheet", sheet.shape)
        json.dump(out, open(f"{s.web}/scene.json", "w"), separators=(",", ":")); total = 0
        for f in sorted(os.listdir(s.web)): n = os.path.getsize(f"{s.web}/{f}")/1e6; total += n; print(f"{n:6.2f} MB  {f}")
        print(f"{total:6.2f} MB  in all")


class Map:
    """A picture of the ground seen from above, for ground.png: g = Map(-64, -44, 128). Each channel is an N x N array, row = z, column = x."""
    def __init__(s, x0, z0, size, N=1024): s.x0, s.z0, s.size, s.N = x0, z0, size, N; s.X, s.Z = np.meshgrid(x0+(np.arange(N)+.5)*size/N, z0+(np.arange(N)+.5)*size/N)
    def shape(s, *polygons):
        m = np.zeros((s.N, s.N), np.uint8)
        for pts in polygons: cv2.fillPoly(m, [np.round((np.array(pts, float)-[s.x0, s.z0])/s.size*s.N).astype(np.int32)], 1)
        return m > 0
    def line(s, pts, half):
        """A path along a smooth curve through pts, half metres to each side. Returns signed distance to its edge (negative on the path), and the direction it runs (tx, tz)."""
        from scipy.interpolate import splprep, splev
        p = np.array(pts, float); tck, _ = splprep(p.T, s=0, k=min(3, len(p)-1)); q = np.array(splev(np.linspace(0, 1, 600), tck)).T; d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); best = np.full((s.N, s.N), 1e9); tx, tz = np.zeros_like(best), np.ones_like(best)
        for (x, z), (dx, dz) in zip(q, d): dd = np.hypot(s.X-x, s.Z-z)-half; m = dd < best; best[m] = dd[m]; tx[m] = dx; tz[m] = dz
        return best, tx, tz
    def distance(s, mask): return (cv2.distanceTransform((~mask).astype(np.uint8), cv2.DIST_L2, 5)-cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 5))*s.size/s.N     # signed, metres, negative inside
    def seen(s, p, level=0.): """Where each spot of flat ground falls in the painting: x, y, and whether it is in view."""; near = np.maximum(s.Z, .1); x, y = p.px(s.X, np.full_like(s.X, level), near); return x, y, (s.Z > p.ZC) & (x > 0) & (x < p.W-1) & (y > p.hor) & (y < p.H-1)
    def look(s, a, x, z): return map_coordinates(np.asarray(a, np.float32), [(np.asarray(z)-s.z0)/s.size*s.N-.5, (np.asarray(x)-s.x0)/s.size*s.N-.5], order=1, mode="nearest")
    def write(s, p, *layers, name="ground.png"):
        """Each layer is three channels (0..1 each) and becomes one square of the picture, stacked downwards: channel order r, g, b."""
        cv2.imwrite(f"{p.web}/{name}", np.vstack([np.dstack([enc(c) for c in l]) for l in layers])[..., ::-1])


def compare(p, shot, out="compare.png"):
    """Check a screenshot taken from the painter's spot, standing just inside the frame's plane, against the painting: portal.pose(0, 0, 0, 0). Writes painting | shot | difference."""
    im = cv2.imread(shot); h, w = im.shape[:2]; asp = w/h; half = min(np.tan(.7), np.tan(.47)*asp) if asp > 1 else np.tan(.61)*max(asp, .55); f = w/2/half; x0, x1 = [w/2+v/p.F*f for v in (-800, 800)]; y0, y1 = h/2-p.hor/p.F*f, h/2+(p.H-p.hor)/p.F*f
    a, b, c, d = [int(round(v)) for v in (max(x0, 0), max(y0, 0), min(x1, w), min(y1, h))]; crop = im[b:d, a:c]; M = np.float32([[1600/(x1-x0), 0, (a-x0)/(x1-x0)*1600], [0, p.H/(y1-y0), (b-y0)/(y1-y0)*p.H]]); want = cv2.warpAffine(p.small, M, (c-a, d-b), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP)
    e = np.abs(crop.astype(int)-want).astype(np.uint8); m = 12; print(f"mean difference {e[m:-m, m:-m].mean():.1f}/255, mean colour shift {(crop.astype(int)-want)[m:-m, m:-m].mean((0, 1)).round(1)[::-1]} (r, g, b)"); s = np.hstack([want, crop, np.clip(e.astype(int)*2, 0, 255).astype(np.uint8)]); p.save(out, s)
