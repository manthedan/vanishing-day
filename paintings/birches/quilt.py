"""Growing more of a painted surface out of real pieces of it (image quilting, Efros and Freeman): blocks of the painter's own paint, each chosen to agree with
its neighbours and joined along the line where the two differ least. Nothing is drawn; everything is cut from the scan."""
import numpy as np, cv2
from numba import njit


@njit(cache=True)
def _seam(e, known, side):
    """Mark where the new block may be used, cutting along the cheapest path through the overlap at one side (0 left, 1 right, 2 top, 3 bottom)."""
    if side == 1: e = e[:, ::-1]; known = known[:, ::-1]
    if side == 2: e = e.T; known = known.T
    if side == 3: e = e[::-1].T; known = known[::-1].T
    h, w = e.shape; use = np.ones((h, w), np.uint8); ov = 0
    for x in range(w//2):                                     # how wide the overlap is
        n = 0
        for y in range(h): n += known[y, x]
        if n < h*.6: break
        ov = x+1
    if ov > 3:
        c = e[:, :ov].copy(); 
        for y in range(1, h):
            for x in range(ov): c[y, x] += min(c[y-1, max(x-1, 0)], c[y-1, x], c[y-1, min(x+1, ov-1)])
        x = 0
        for i in range(ov):
            if c[h-1, i] < c[h-1, x]: x = i
        for y in range(h-1, -1, -1):
            use[y, :x] = 0
            if y:
                b = x
                for q in (x-1, x+1):
                    if 0 <= q < ov and c[y-1, q] < c[y-1, b]: b = q
                x = b
    if side == 1: use = use[:, ::-1]
    if side == 2: use = use.T
    if side == 3: use = use.T[::-1]
    return use.copy()


def quilt(src, valid, size, block=(96, 96), over=32, tries=220, seed=1, start=None, known=None, wrap=(True, True), rows=None, spread=60, soft=1.2, bias=None):
    """src, valid: the paint and where it may be taken from. size: (h, w) of the result. start, known: a result already partly filled in. wrap: join up (around, up and down).
    rows(y): for each row of the result, the row of src to look near (within spread); None = anywhere. bias(y, x) may add to a candidate's cost."""
    rng = np.random.default_rng(seed); H, W = size; bh, bw = block; out = np.zeros((H, W, 3), np.float32) if start is None else start.astype(np.float32).copy(); kn = np.zeros((H, W), np.uint8) if known is None else known.astype(np.uint8).copy(); locked = kn.copy()
    sh, sw = valid.shape; ok = cv2.boxFilter((valid > 0).astype(np.float32), -1, (bw, bh), anchor=(0, 0), borderType=cv2.BORDER_CONSTANT); ok = np.where(np.add.outer(np.arange(sh), 0*np.arange(sw))+bh <= sh, ok, 0); ok = np.where(np.arange(sw)[None]+bw <= sw, ok, 0); good = ok > .985
    if good.sum() < 40: good = ok > np.quantile(ok[ok > 0], .97)
    ys, xs = np.where(good); order = np.argsort(ys, kind="stable"); ys, xs = ys[order], xs[order]; src = src.astype(np.float32); used = np.zeros(len(ys), np.float32); stepy, stepx = bh-over, bw-over
    ny, nx = int(np.ceil(H/stepy)), int(np.ceil(W/stepx)); gy, gx = [np.round(np.linspace(0, n, k, endpoint=False)).astype(int) for n, k in ((H, ny), (W, nx))]
    for y0 in gy:
        for x0 in gx:
            iy, ix = np.arange(y0, y0+bh), np.arange(x0, x0+bw); my = iy % H if wrap[1] else np.clip(iy, 0, H-1); mx = ix % W if wrap[0] else np.clip(ix, 0, W-1); K = kn[np.ix_(my, mx)]
            if K.all(): continue
            old = out[np.ix_(my, mx)]
            if rows is not None: c = rows(y0+bh/2)-bh/2; a, b = np.searchsorted(ys, [c-spread, c+spread]); a, b = (a, b) if b-a > 12 else (max(0, min(a, len(ys)-400)), min(len(ys), max(b, 400, a+1)))
            else: a, b = 0, len(ys)
            pick = rng.integers(a, b, tries); best, at = 1e18, pick[0]; k3 = K[::3, ::3].astype(np.float32)[..., None]; o3 = old[::3, ::3]; n = k3.sum()+1e-3
            for i in pick:
                d = src[ys[i]:ys[i]+bh:3, xs[i]:xs[i]+bw:3]-o3; e = float((d*d*k3).sum()/n)*(1+used[i]*.6)+rng.random()*20+(bias(ys[i], xs[i]) if bias else 0)
                if e < best: best, at = e, i
            sy, sx = ys[at], xs[at]; near = (np.abs(ys-sy) < bh*.5) & (np.abs(xs-sx) < bw*.5); used[near] += 2.2; new = src[sy:sy+bh, sx:sx+bw]; err = ((new-old)**2).sum(2)*K; use = np.ones((bh, bw), np.uint8)
            for side in range(4): use &= _seam(err, K, side)
            use = np.where(K > 0, use, 1).astype(np.float32); use = cv2.GaussianBlur(use, (0, 0), soft) if soft else use; use = np.where(K > 0, use, 1.); use = np.where(locked[np.ix_(my, mx)] > 0, np.minimum(use, 1-cv2.erode(locked[np.ix_(my, mx)], np.ones((9, 9), np.uint8))), use)[..., None]
            out[np.ix_(my, mx)] = old*(1-use)+new*use; kn[np.ix_(my, mx)] = 1
    return np.clip(out, 0, 255).astype(np.uint8)
