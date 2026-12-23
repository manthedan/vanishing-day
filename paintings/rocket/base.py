"""Stage 1: the scan, squared up, with its sparks, lamps and people taken off the canvas (so that they can move) and real paint put back behind them."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
from scipy import ndimage as nd
HOR, HW, EYE = 1519., 1.42, 3.5
def painting(): return Painting("rocket", "rocket.jpg", crop=(.0125, .003, .989, .9835), hor=HOR, hw=HW, eye=EYE, longest=3900)

def shift_heal(im, mask, reach=(14, 60), seed=3, tries=40):
    """Small spots: copy paint of the same tone from close by, a whole spot at a time, with a soft edge."""
    rng = np.random.default_rng(seed); out = im.copy(); m = mask.astype(np.uint8); lb, n = nd.label(m); H, W = m.shape; soft = cv2.GaussianBlur(im, (0, 0), 3).astype(np.float32)
    for i, sl in enumerate(nd.find_objects(lb)):
        y0, y1, x0, x1 = max(sl[0].start-6, 0), min(sl[0].stop+6, H), max(sl[1].start-6, 0), min(sl[1].stop+6, W); here = (lb[y0:y1, x0:x1] == i+1).astype(np.uint8); ring = (cv2.dilate(here, np.ones((9, 9), np.uint8)) > 0) & (m[y0:y1, x0:x1] == 0); best = (1e9, None); w = max(y1-y0, x1-x0)
        if not ring.any(): continue
        for k in range(tries):
            a = rng.uniform(0, 6.283); r = w*.8+rng.uniform(*reach)*(1+k/25); dy, dx = int(np.sin(a)*r), int(np.cos(a)*r)
            if y0+dy < 0 or x0+dx < 0 or y1+dy > H or x1+dx > W: continue
            bad = (m[y0+dy:y1+dy, x0+dx:x1+dx] & cv2.dilate(here, np.ones((9, 9), np.uint8))).sum(); e = np.abs(soft[y0+dy:y1+dy, x0+dx:x1+dx][ring]-soft[y0:y1, x0:x1][ring]).mean()+bad*3.
            if e < best[0]: best = (e, (dy, dx))
        if best[1] is None: continue
        dy, dx = best[1]; al = cv2.GaussianBlur(cv2.dilate(here, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1.6)[..., None]; al = np.maximum(al, here[..., None]); src = im[y0+dy:y1+dy, x0+dx:x1+dx].astype(np.float32); off = np.clip(soft[y0:y1, x0:x1][ring].mean(0)-soft[y0+dy:y1+dy, x0+dx:x1+dx][ring].mean(0), -12, 12)
        out[y0:y1, x0:x1] = np.clip(out[y0:y1, x0:x1]*(1-al)+(src+off)*al, 0, 255).astype(np.uint8)
    return out

def find_specks(im, K, thr=(9., 14.), top=1.):
    """Dabs of bright paint on the dark: a mask and one label per dab. im is at K pixels per 1600-wide pixel."""
    lab = lab_of(im); s = max(3, int(17*K)//2*2+1); small = cv2.resize(im, None, fx=1/K, fy=1/K, interpolation=cv2.INTER_AREA); med = cv2.resize(cv2.medianBlur(small, 41), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_LINEAR); ml = lab_of(med)
    d = lab-ml; warm = d[..., 2]; light = d[..., 0]; score = np.maximum(light*.75+np.maximum(warm, 0)*.55, 0); core = score > thr[1]*top; wide = score > thr[0]*top
    lb, n = nd.label(wide, np.ones((3, 3))); keep = np.zeros(n+1, bool); keep[np.unique(lb[core])] = True; keep[0] = False; return keep[lb], lab, d
if __name__ == "__main__":
    p = painting(); K = p.K; print(p.W, p.H, K); m, lab, d = find_specks(p.big, K); v = p.big.copy(); v[m] = (255, 0, 255); p.save("specks.png", cv2.resize(np.hstack([p.big, v]), None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA)); lb, n = nd.label(m); print(n)
