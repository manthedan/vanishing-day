"""Step 3: find brushstrokes.

canvas strokes -> build/canvas_strokes.npy   (cx, cy, angle, length, width, class, layer) in 1600-wide pixels
stroke library -> build/atlas.png + build/atlas.json   individual strokes cut from the full-size scan
"""
import sys; sys.path.insert(0, sys.path[0]+"/../../../tools"); from paint import *; from paint import _grow
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = f"{root}/build"
big = cv2.imread(f"{B}/clean4096.png"); cls = cv2.imread(f"{B}/cls.png", 0)
S = 2                                             # analyse at 3200 px wide
h, w = cls.shape; HH, WW = h*S, w*S
im = scaled(big, (WW, HH))
lab = cv2.cvtColor(im.astype(np.float32)/255, cv2.COLOR_BGR2LAB)
C = scaled_hard(cls, (WW, HH))

# Bristle marks run along a stroke, so the fine gradients point across it.
gx = np.zeros((HH, WW), np.float32); jxx = gx.copy(); jyy = gx.copy(); jxy = gx.copy()
for ch, wt in ((0, 1.), (1, .5), (2, .5)):
    s = soften(lab[..., ch], 1.2)
    a, b = cv2.Scharr(s, cv2.CV_32F, 1, 0), cv2.Scharr(s, cv2.CV_32F, 0, 1)
    jxx += wt*a*a; jyy += wt*b*b; jxy += wt*a*b
def orient(sig):
    A, D, O = [soften(j, sig) for j in (jxx, jyy, jxy)]
    th = .5*np.arctan2(2*O, A-D) + np.pi/2
    co = np.sqrt((A-D)**2 + 4*O*O)/(A+D+1e-6)
    return th.astype(np.float32), co.astype(np.float32)
th, co = orient(9.0)
smooth = cv2.bilateralFilter(soften(lab, 1.0), 9, 12, 5)

rng = np.random.default_rng(1)
def layer(step, maxL, maxW, minL, thr, lid):
    out = []
    for y in np.arange(step/2, HH, step):
        for x in np.arange(step/2, WW, step):
            sx = np.clip(x+rng.uniform(-.5, .5)*step, 4, WW-5); sy = np.clip(y+rng.uniform(-.5, .5)*step, 4, HH-5)
            a = float(th[int(sy), int(sx)])
            e, c = _grow(smooth, th, C, sx, sy, a, maxL/2*1.4, maxW/2*1.6, thr, .6)
            L = min(max(e[0]+e[1], minL), maxL); wd = min(max(e[2]+e[3], minL*.28), maxW, L*.6)
            mx, my = (e[0]-e[1])/2, (e[2]-e[3])/2
            mx = np.clip(mx, -L*.35, L*.35); my = np.clip(my, -wd*.35, wd*.35)
            cx = sx+np.cos(a)*mx-np.sin(a)*my; cy = sy+np.sin(a)*mx+np.cos(a)*my
            out.append((cx/S, cy/S, a, L/S*1.12, wd/S*1.25, C[int(sy), int(sx)], lid))
    return out
st = layer(30, 200, 56, 60, 24, 0) + layer(17, 150, 30, 36, 13, 1) + layer(12, 90, 17, 26, 9, 2)
st = np.array(st, np.float32); np.save(f"{B}/canvas_strokes.npy", st)
print("canvas strokes", len(st), [int((st[:, 6] == i).sum()) for i in range(3)])

# ---------- library ----------
full = cv2.imread(f"{B}/full.png"); FK = full.shape[1]/1600
# never pick a stroke with a crow or a patched hole in it
diff = np.abs(cv2.imread(f"{B}/p4096.png").astype(np.int16)-big).max(2) > 12
patched = scaled_hard(dilate(diff.astype(np.uint8), 9), (WW, HH))
CW, CH, COLS, ROWS = 512, 80, 8, 51
cand = []
for _ in range(90000):
    sx, sy = rng.uniform(20, WW-20), rng.uniform(20, HH-20); ix, iy = int(sx), int(sy)
    if co[iy, ix] < .35 or patched[iy, ix]: continue
    a = float(th[iy, ix]); e, c = _grow(smooth, th, C, sx, sy, a, 170, 22, 10.0, .42)
    L, wd = e[0]+e[1], e[2]+e[3]
    if L < 36 or wd < 6 or L/wd < 2.6 or L/wd > 11: continue
    cx = sx+np.cos(a)*(e[0]-e[1])/2-np.sin(a)*(e[2]-e[3])/2; cy = sy+np.sin(a)*(e[0]-e[1])/2+np.cos(a)*(e[2]-e[3])/2
    if not (30 < cx < WW-30 and 30 < cy < HH-30): continue
    # contrast across the two long edges
    con = 0; ok = True
    for s in (-1, 1):
        px = cx-np.sin(a)*s*(wd/2+4)+np.cos(a)*np.linspace(-.35, .35, 9)*L; py = cy+np.cos(a)*s*(wd/2+4)+np.sin(a)*np.linspace(-.35, .35, 9)*L
        px = np.clip(px, 0, WW-1).astype(int); py = np.clip(py, 0, HH-1).astype(int)
        if patched[py, px].any(): ok = False
        con += min(np.linalg.norm(smooth[py, px]-c, axis=1).mean(), 30)
    if ok: cand.append((cx, cy, a, L, wd, con*np.sqrt(L*wd)*co[iy, ix], *c))
cand = np.array(cand, np.float32); print("candidates", len(cand))
ccls = C[cand[:, 1].astype(int), cand[:, 0].astype(int)]
Lc, ac, bc = cand[:, 6], cand[:, 7], cand[:, 8]; Y = cand[:, 1]/S
ang = np.degrees(cand[:, 2]) % 180                              # 0 = level, 90 = upright
upright = (ang > 35) & (ang < 150)
wheat = ccls == 2; path = ccls == 3
red = wheat & (ac > 12); dkg = wheat & (Lc < 52) & (ac < 6)
light = wheat & (Lc > 79) & (bc > 38) & ~red
groups = {
 "wheat_up":    (light & upright & (Y > 400), 60), "wheat_dab": (light & ~upright & (Y < 520), 52),
 "wheat_red":   (red, 26), "wheat_dark": (dkg & upright & (Y > 420), 16),
 "wheat_broad": (wheat & (Lc > 62) & (Lc < 79) & (ac < 8), 34),
 "path_light":  (path & (Lc > 62) & (ac > 5) & (bc < 34), 38), "path_brown": (path & (Lc <= 58) & (ac > 14), 34),
 "path_green":  (path & (ac < -4), 34), "bush": ((ccls == 5) | (ccls == 4), 36),
 "sky_dark":    ((ccls == 1) & (Lc < 30), 26), "sky_mid": ((ccls == 1) & (Lc >= 30) & (Lc < 58), 34), "sky_light": ((ccls == 1) & (Lc >= 58), 18)}
def cut(i):
    """Cut candidate i from the full scan. Returns the patch, its alpha, and how cleanly it stands apart."""
    cx, cy, a, L, wd = cand[i, :5]; f = FK/S
    L2, W2 = L*1.2*f, wd*1.9*f                                   # source size in scan pixels, with margin
    sc = min(CW/L2, CH/W2); dw, dh = int(L2*sc)//2*2, int(W2*sc)//2*2
    M = np.array([[np.cos(a)/sc, -np.sin(a)/sc, 0], [np.sin(a)/sc, np.cos(a)/sc, 0]], np.float32)
    M[:, 2] = np.array([cx*f, cy*f])-M[:, :2]@np.array([dw/2, dh/2])
    patch = cv2.warpAffine(full, M, (dw, dh), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
    pl = cv2.cvtColor(soften(patch, 1.6).astype(np.float32)/255, cv2.COLOR_BGR2LAB)
    yy, xx = np.mgrid[0:dh, 0:dw]; u = (xx+.5)/dw*2-1; v = (yy+.5)/dh*2-1
    core = (np.abs(u) < .7) & (np.abs(v) < .3); mc = np.median(pl[core], axis=0); sd = np.linalg.norm(pl[core]-mc, axis=1).mean()
    dE = np.sqrt(.55*(pl[..., 0]-mc[0])**2+(pl[..., 1]-mc[1])**2+(pl[..., 2]-mc[2])**2)
    m = (dE < max(9, 1.6*sd)).astype(np.uint8)
    m = closed(m, (5, 13), oval=True)
    m |= ((np.abs(u) < .7) & (np.abs(v) < .3)).astype(np.uint8)
    m = opened(m, 9, oval=True)
    _, lb = cv2.connectedComponents(m)
    if lb[dh//2, dw//2] == 0: return None
    m = (lb == lb[dh//2, dw//2]).astype(np.uint8)
    cont, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = np.zeros_like(m); cv2.drawContours(m, cont, -1, 1, -1)
    touch = (m[2].mean()+m[-3].mean())/2 + .5*(m[:, 2].mean()+m[:, -3].mean())/2
    # ragged, brush-shaped ends in place of straight cuts
    k = np.random.default_rng(int(i)); nz = soften(k.normal(size=(dh, 1)).astype(np.float32), 2.2)[:, 0]; nz /= np.abs(nz).max()+1e-6
    ends = 1-np.abs(u)-.05-.05*nz[:, None]*np.sign(u)-.10*np.abs(v)**3
    sides = 1-np.abs(v)-.04-.05*np.sin(u*7+i)*.5
    al = soften(m.astype(np.float32), 1.4)*np.clip(ends/.025, 0, 1)*np.clip(sides/.08, 0, 1)
    area = m.mean(); wid = m.sum()/max(1, m.any(0).sum()); lng = m.any(0).sum()
    ring = (dilate(m, 9)-m) > 0; con = min(dE[ring].mean() if ring.any() else 0, 26)
    q = con/(4+sd)*(1-touch)**2*min(lng/max(wid, 1)/5, 1.25)*(.4+.6*min(co[int(cy), int(cx)]/.7, 1))
    if not .28 < area < .9: q *= .3
    return patch, m, al, q
atlas = np.zeros((ROWS*CH, COLS*CW, 4), np.uint8); info = []; cell = 0; ranges = {}
for name, (mask, want) in groups.items():
    idx = np.where(mask)[0]; idx = idx[np.argsort(-cand[idx, 5])][:2600]
    scored = [(r[3], i) for i in idx for r in [cut(i)] if r is not None]; scored.sort(reverse=True); got = []; start = cell
    for q, i in scored:
        if len(got) >= want or cell >= COLS*ROWS: break
        if any(np.hypot(cand[i, 0]-cand[j, 0], cand[i, 1]-cand[j, 1]) < 22 for j in got): continue
        patch, m, al, _ = cut(i); dh, dw = m.shape; L, wd = cand[i, 3:5]
        # carry the stroke's own colour past its edge so filtering never picks up a neighbour
        er = erode(m, 3); er = er if er.any() else m
        rgb = carry(patch, er)
        if name.startswith("sky"):                               # drop the pinprick glints of varnish; enlarged, they read as snow
            med = cv2.medianBlur(rgb, 9); glint = (rgb.max(2).astype(int)-med.max(2)) > 26
            glint = dilate(glint.astype(np.uint8), 3) > 0; rgb = np.where(glint[..., None], med, rgb)
        r, cc = divmod(cell, COLS); x0, y0 = cc*CW, r*CH
        atlas[y0:y0+CH, x0:x0+CW, :3] = cv2.copyMakeBorder(rgb, 0, CH-dh, 0, CW-dw, cv2.BORDER_REPLICATE)
        atlas[y0:y0+dh, x0:x0+dw, 3] = np.clip(al*255, 0, 255)
        mean = patch[m > 0].mean(0)[::-1]
        info.append([x0, y0, dw, dh, *[round(float(t), 1) for t in mean], round(float(L), 1), round(float(wd), 1)])
        got.append(i); cell += 1
    ranges[name] = [start, cell-start]
print(ranges, "cells", cell, "of", COLS*ROWS)
cv2.imwrite(f"{B}/atlas.png", atlas); json.dump({"size": [COLS*CW, ROWS*CH], "ranges": ranges, "strokes": info}, open(f"{B}/atlas.json", "w"))
al = atlas[..., 3:]/255.; bg = np.full(atlas.shape[:2]+(3,), 128, np.float32)
cv2.imwrite(f"{B}/dbg_atlas.png", scaled((bg*(1-al)+atlas[..., :3]*al).astype(np.uint8), .42))
