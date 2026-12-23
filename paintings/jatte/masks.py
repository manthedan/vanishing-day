"""Sharpen the outlines in figures.py against the paint, and show them."""
from prep import *; from figures import F
PAD = 180                                                         # room beyond the canvas for things it cuts through
def raster(polys, lines, shape, S, off=0):
    m = np.zeros(shape, np.uint8)
    for q in polys or []: cv2.fillPoly(m, [np.round((np.array(q, float)+[off, 0])*S*16).astype(np.int32)], 1, shift=4)
    for q, w in lines or []: cv2.polylines(m, [np.round((np.array(q, float)+[off, 0])*S*16).astype(np.int32)], False, 1, max(1, round(w*S)), shift=4)
    return m
def outline(p, name, f, S=2, band=5):
    """visible (true paint) and full (with the hidden part) masks, S times 1600 wide, with PAD px either side."""
    H, W = p.H*S, (1600+2*PAD)*S; sh = (H, W); rough = raster(list(f["polys"])+list(f.get("add", [])), None, sh, S, PAD); hole = raster(f.get("hole"), None, sh, S, PAD); rough[hole > 0] = 0
    out = rough.copy()
    if rough.any() and not f.get("raw"):
        ys, xs = np.where(rough); b = band*S+8; y0, y1, x0, x1 = max(0, ys.min()-b), min(H, ys.max()+b), max(PAD*S, xs.min()-b), min((PAD+1600)*S, xs.max()+b)
        im = p.two[y0:y1, x0-PAD*S:x1-PAD*S]; m = rough[y0:y1, x0:x1]; size = np.sqrt(m.sum()); k = max(1, int(min(band*S, size*.05))); el = lambda r: cv2.getStructuringElement(2, (2*r+1,)*2)
        g = np.where(cv2.erode(m, el(k)) > 0, 1, np.where(m > 0, 3, np.where(cv2.dilate(m, el(k)) > 0, 2, 0))).astype(np.uint8)
        if (g == 1).sum() > 60 and (g == 0).sum() > 60:
            try: cv2.setRNGSeed(1); cv2.grabCut(im, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); r = ((g == 1) | (g == 3)).astype(np.uint8)
            except cv2.error: r = m
            r = (cv2.GaussianBlur(r.astype(np.float32)*.65+m*.35, (0, 0), 1.6 if size > 80 else .9) > .5).astype(np.uint8); n, lb, st, _ = cv2.connectedComponentsWithStats(r); keep = np.array([True]+[st[i, 4] > .03*r.sum() for i in range(1, n)]); r = r*keep[lb]; out[y0:y1, x0:x1] = r.astype(np.uint8)
    out |= raster(None, f.get("line"), sh, S, PAD); out[hole > 0] = 0; vis = out.copy(); vis[:, :(PAD+14)*S] = 0; vis[:, (PAD+1586)*S:] = 0; vis[:11*S] = 0
    full = out | raster(f.get("hide"), None, sh, S, PAD); return vis, full
def all_masks(p, S=2):
    p.two = cv2.GaussianBlur(cv2.resize(p.big, (1600*S, p.H*S), interpolation=cv2.INTER_AREA), (0, 0), 1.5); return {n: outline(p, n, f, S) for n, f in F.items()}
if __name__ == "__main__":
    p = load(); M = all_masks(p); np.savez_compressed(f"{p.build}/masks.npz", **{f"{n}_{k}": np.packbits(v) for n, (a, b) in M.items() for k, v in (("vis", a), ("full", b))})
    S = 2; base = cv2.copyMakeBorder(cv2.resize(p.big, (3200, p.H*2), interpolation=cv2.INTER_AREA), 0, 0, PAD*2, PAD*2, cv2.BORDER_CONSTANT); v = base.copy(); rng = np.random.default_rng(3)
    for n, (a, b) in M.items():
        c = tuple(int(q) for q in cv2.cvtColor(np.uint8([[[rng.integers(180), 255, 255]]]), cv2.COLOR_HSV2BGR)[0, 0]); 
        for m, t in ((b, 1), (a, 2)): cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); cv2.drawContours(v, cs, -1, c, t)
    cv2.imwrite(f"{p.build}/outlines.png", v)
    for i, (x, y) in enumerate(((0, 180), (400, 180), (800, 180), (1200, 0), (0, 540), (400, 540), (780, 540), (1160, 540), (1000, 0), (400, 0))):
        cv2.imwrite(f"{p.build}/o{i}.png", v[y*2:(y+520)*2, (x+PAD)*2-120:(x+PAD)*2+1080])
