import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, "..", "..", "tools")]
from paint import *
import prep as Q, layout
P, C, AX = layout.solve(); NAMES = layout.NAMES
def cut(p, poly, band=13, rounds=3):
    """Move a rough outline to where the colours really change: GrabCut inside a band round it."""
    m = np.zeros((p.H, p.W), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 1); k = np.ones((2*band+1,)*2, np.uint8); inn, out = cv2.erode(m, k), cv2.dilate(m, k); g = np.where(inn > 0, 1, np.where(out > 0, np.where(m > 0, 3, 2), 0)).astype(np.uint8)
    lab = cv2.cvtColor(cv2.bilateralFilter(p.small, 9, 30, 5), cv2.COLOR_BGR2LAB); ys, xs = np.where(out); a = np.s_[max(0, ys.min()-60):ys.max()+60, max(0, xs.min()-60):xs.max()+60]
    gg = g[a].copy(); cv2.grabCut(lab[a].copy(), gg, None, np.zeros((1, 65)), np.zeros((1, 65)), rounds, cv2.GC_INIT_WITH_MASK); r = np.zeros_like(m); r[a] = ((gg == 1) | (gg == 3)); r = cv2.morphologyEx(cv2.morphologyEx(r, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lb, st, _ = cv2.connectedComponentsWithStats(r); return lb == 1+st[1:, 4].argmax()
def painting(n):
    q = P[n]; p = Painting("stacks", Q.SCANS[n], Q.CROPS[n], hor=q["hor"], hw=800*3.2/q["F"], eye=q["eye"], longest=4096 if n == "summer" else 3000); p.n, p.q = n, q; p.build = f"{HERE}/build/{n}"; os.makedirs(p.build, exist_ok=True)
    if n != "summer": p.web = f"{p.build}/web"; os.makedirs(p.web, exist_ok=True)
    xs = np.arange(1600); at = lambda l: np.interp(xs, *zip(*l)); yy = np.arange(p.H)[:, None]; sky, tree, foot = at(Q.SKYLINE[n]), at(Q.TREELINE[n]), at(Q.FOOTLINE[n]); p.skyline, p.treeline, p.footline = sky, tree, foot
    c = np.full((p.H, p.W), Q.FIELD, np.uint8); c[yy < foot] = Q.TREE; c[yy < np.minimum(tree, foot)] = Q.HILL; c[yy < sky] = Q.SKY; p.cls[:] = c
    if n in ("summer", "gold"):                               # the line between sky and hills, by colour
        lab = lab_of(cv2.GaussianBlur(p.small, (0, 0), 2)); d = (yy-sky)
        for x in range(1600):
            i = np.arange(max(0, int(sky[x])-16), int(sky[x])+16); v = lab[i, max(0, x-3):x+4].mean(1); up, dn = lab[max(0, i[0]-12):i[0]+1, x].mean(0), lab[i[-1]:i[-1]+12, x].mean(0); s = np.linalg.norm(v-up, axis=1) > np.linalg.norm(v-dn, axis=1); cost = np.cumsum(s) + np.sum(~s)-np.cumsum(~s); sky[x] = i[cost.argmin()]
        sky[:] = cv2.GaussianBlur(cv2.medianBlur(sky.astype(np.float32)[None], 5), (9, 1), 0)[0]; band = (yy < sky) & (c == Q.HILL); p.cls[band] = Q.SKY; p.cls[(yy >= sky) & (c == Q.SKY)] = Q.HILL
    p.poly(Q.HOUSE, *Q.HOUSES[n]); p.poly(Q.SHADE, *Q.SHADES[n]); far, near = (Q.B, Q.A) if n in ("summer", "frost") else (Q.A, Q.B); sh = np.zeros((p.H, p.W), bool)
    for s in Q.SHADES[n]: sh |= cut(p, s, 11)
    p.cls[p.cls == Q.SHADE] = Q.FIELD; p.cls[sh] = Q.SHADE
    for k in (far, near): p.cls[cut(p, Q.STACKS[n][0 if k == Q.A else 1])] = k
    lab = lab_of(cv2.GaussianBlur(p.small, (0, 0), 1.5)); warm = lab[..., 1]*.8+lab[..., 2]*.2 > (9 if n == "summer" else 14)       # the burning rim round a stack belongs to the stack, not to the trees behind it
    for k, wide in ((far, 21 if n == "summer" else 11), (near, 21 if n == "summer" else 11)):
        m = p.cls == k; ring = (cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*wide+1,)*2)) > 0) & ~np.isin(p.cls, (Q.A, Q.B, Q.SHADE)); foot = np.where(m)[0].max(); ring[foot-6:] = False; core = cv2.dilate(m.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
        g = cv2.morphologyEx((ring & (warm | core)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)) > 0; g &= ring; nn, lb = cv2.connectedComponents((g | m).astype(np.uint8)); p.cls[g & (lb == lb[tuple(np.argwhere(m)[len(np.argwhere(m))//2])])] = k
    p.show_labels(); return p
if __name__ == "__main__":
    v = []
    for n in NAMES:
        p = painting(n); e = cv2.Canny(p.cls*20, 1, 1); im = p.small.copy(); im[cv2.dilate(e, np.ones((2, 2), np.uint8)) > 0] = (0, 255, 0); v.append(im); p.save("edges.png", im)
    h = max(i.shape[0] for i in v); v = [cv2.copyMakeBorder(i, 0, h-i.shape[0], 0, 0, 0) for i in v]; cv2.imwrite(f"{HERE}/look/labels.png", np.vstack([np.hstack(v[:2]), np.hstack(v[2:])]))
