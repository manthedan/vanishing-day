"""Step 2. The land as a real place: a map of heights whose outlines, seen from the painter's spot, are exactly his, carried on all the way round. And a map of the colour of the snow."""
from picture import *
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
F = 1600*3.2/(2*HW); N, X0, Z0 = 1024, -512., -400.                  # one metre a cell
# The ground along the line of sight: a bank under the painter, the edge of the wood, down to the frozen lake, up to the foot of the mountains. Metres.
P = PchipInterpolator(*np.array([(-1200, 4), (-330, 5), (-200, 7), (-130, 10), (-85, 11), (-50, 8), (-25, 4.6), (-8, 2.2), (0, 1.6), (3, 1.36), (5, .86), (6.4, .37), (7.35, 0), (14, 0), (20, -.45), (28, -1.15), (46, -2.2), (62, -2.65), (76, -2.75), (95, -2.25), (118, -1.2), (140, -.2), (160, 1), (175, 1.9), (200, 2.6), (300, 4), (1200, 6)], float).T)
row = lambda z: HOR+(EYE-P(z))/z*F
_z = np.geomspace(7.4, 175, 4000); _r = row(_z); z_at = lambda y: np.interp(-np.asarray(y, float), -_r, _z)       # where the plain is seen on row y
foot_z = lambda x: z_at(np.interp(x, *np.array(FOOT, float).T))
B = lambda v: (lambda x: v+0*x)
LAYER = {31: (foot_z, 184, 30), 25: (foot_z, 190, 34), 24: (lambda x: foot_z(x)+(175-foot_z(x))*smooth(40, 300, x), 262, 60), 29: (lambda x: 170+(foot_z(x)-170)*smooth(980, 1300, x), 285, 60), 28: (B(215.), 335, 70), 23: (B(215.), 330, 70), 27: (B(235.), 335, 60), 21: (B(270.), 385, 50), 26: (B(290.), 400, 40), 20: (B(330.), 425, 40)}   # foot, top (metres away), roundness of the crest
_t = np.linspace(0, 1, 400); _g = .55*_t+.45*(1-np.sqrt(1-_t**2)); G = lambda t: np.interp(t, _t, _g); GI = lambda q: np.interp(q, _g, _t)
TOPS = {k: min(y for _, y in LINES[k]) for k in LINES}
_SOFT = {}
def _soft(k):
    """How high the crest stands, column by column, without its small bumps: those belong to the outline, not to the depth, or from the side a mountain grows a nose and a chin."""
    if k not in _SOFT:
        a = np.arange(-1500., 3100., 4.); yb = row(LAYER[k][0](a)); yr = np.minimum(row_of(LINES[k], a), yb-1); r = np.clip((yb-yr)/(yb-TOPS[k]), .004, 1); on = (yr < yb-1.5).astype(float); sg = 14 if k in (21, 20, 26, 27) else 7
        _SOFT[k] = (a, np.clip(gaussian_filter(r*on, sg)/np.maximum(gaussian_filter(on, sg), 1e-3), .004, 1))
    return _SOFT[k]
def layer(k, x):
    """Along the line of sight through column x: foot (z, row) and crest (z, row) of mountain k."""
    x = np.asarray(x, float); fz, zt, _ = LAYER[k]; zb = fz(x); yb = row(zb); yr = np.minimum(row_of(LINES[k], x), yb-1); rel = np.interp(x, *_soft(k)); return zb, yb, zb+(np.maximum(zt-zb, 8))*rel**.6, yr
def depth(x, y, k):
    """How far away the painter's stroke at (x, y) on mountain k lies."""
    zb, yb, zr, yr = layer(k, x); return zb+(zr-zb)*G(np.clip((yb-y)/(yb-yr), 0, 1))
rise = lambda y, z: EYE+(HOR-y)/F*z
def smooth_(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def rng3(seed): return np.random.default_rng(seed)
def blotch(X, Z, scale, seed): r = rng3(seed).normal(size=(64, 64)).astype(np.float32); r = gaussian_filter(r, 1.1, mode="wrap")*3; return map_coordinates(r, [Z/scale+20, X/scale+20], order=3, mode="grid-wrap")
def heights():
    X, Z = np.meshgrid(X0+np.arange(N)+.5, Z0+np.arange(N)+.5); u = np.abs(X)/np.maximum(Z, 1.); lo = 3+.70*np.maximum(Z, 0); off = smooth_(lo, lo+14+.5*np.maximum(Z, 0), np.abs(X))
    Zs = Z+off*(9*np.sin(X*.045+1)+5*np.sin(X*.11+.4))*smooth(150, 40, np.abs(Z)); H = P(Zs)+off*(.35*blotch(X, Z, 9, 1)+.9*blotch(X, Z, 40, 2)*smooth(20, 120, np.abs(X))); H = H+smooth(-60, -10, -np.abs(Z+20))*off*1.2*blotch(X, Z, 22, 3)
    S = np.zeros_like(H)                                              # how much of this spot is mountain
    v = Z > 60; x = 800+X[v]/Z[v]*F; z = Z[v]; h = np.full(z.shape, -99.)
    for k in ORDER:
        zb, yb, zr, yr = layer(k, x); t = GI(np.clip((z-zb)/np.maximum(zr-zb, 1), 0, 1)); face = rise(yb-t*(yb-yr), z); d = z-zr
        a = np.arange(-1400, 3000, 4.); g = [np.stack(layer(k, a)[2:])]; g += [gaussian_filter(g[0], (0, sg)) for sg in (10, 30, 70)]; q = np.interp(np.clip(d, 0, 90), [0, 12, 40, 90], [0, 1, 2, 3]); xi = (np.clip(x, -1400, 2996)+1400)/4; zr2, yr2 = (map_coordinates(np.stack([v2[j] for v2 in g]), [q, xi], order=1) for j in (0, 1)); top = np.minimum(rise(yr2, zr2), rise(yr, zr)+d.clip(0)*.4)      # the far side forgets the small bumps of the crest
        R = LAYER[k][2]; s = (HOR-yr)/F; d1 = R*(s+.62); back = np.where(d < d1, top+s*d-d*d/(2*R), top+s*d1-d1*d1/(2*R)-.62*(d-d1)); q = np.where(z < zb, -99, np.where(z <= zr, face, back)); q = np.where(yr > yb-1.5, -99, q); h = np.maximum(h, q)
    G0 = H.copy(); H[v] = np.maximum(H[v], h)
    # Mountains nobody painted: round, smooth, like loaves, with a lean and a few gullies.
    W = np.full(H.shape, -99.); r = rng3(4)
    for cx, cz, A, R, sq in [(-318, 196, 92, 118, 1.25), (-404, 120, 128, 120, .9), (-352, -8, 74, 104, 1.2), (-452, -120, 118, 130, 1.), (-330, -190, 46, 110, 1.4), (-206, -330, 52, 130, 1.5), (-40, -372, 40, 150, 1.8), (150, -350, 60, 140, 1.4), (322, -262, 58, 124, 1.2), (440, -150, 122, 126, 1.), (356, -22, 66, 100, 1.2), (446, 96, 136, 122, .9), (352, 176, 80, 104, 1.1), (470, 300, 150, 130, 1.), (-470, 330, 140, 130, 1.), (420, -330, 90, 140, 1.), (-420, -330, 96, 140, 1.)]:
        a = np.arctan2(Z-cz, X-cx); ph = r.uniform(0, 6.28, 5); th = r.uniform(0, 3.14); dx, dz = X-cx, Z-cz; e1, e2 = dx*np.cos(th)+dz*np.sin(th), -dx*np.sin(th)+dz*np.cos(th); d = np.hypot(e1/np.sqrt(sq), e2*np.sqrt(sq))/R
        d = d*(1+.10*np.sin(a*2+ph[0])+.05*np.sin(a*5+ph[1])+.022*np.sin(a*11+ph[2])*smooth(.2, .7, d)); W = np.maximum(W, A*(np.exp(-(d*1.25)**1.9)*1.08-.08))
        d2 = np.hypot(dx-R*.5*np.cos(ph[3]), dz-R*.5*np.sin(ph[3]))/(R*.62); W = np.maximum(W, A*.55*(np.exp(-(d2*1.25)**2.)*1.08-.08))
    W = np.maximum(W, 0)*np.where(Z > 30, 1-(1-smooth(.66, .92, u))*smooth(30, 60, Z), 1); infront = G0+W; q = 800+X[v]/Z[v]*F; sky = np.min([row_of(LINES[k], q) for k in ORDER], axis=0); cap = np.full(z.shape, 1e3); ins = (q > -40) & (q < 1640); cap[ins] = rise(sky[ins], z[ins])-1.5; m = infront[v]; infront[v] = np.minimum(m, np.maximum(cap, h)); H = np.maximum(H, infront)
    S = smooth(.6, 6, H-G0); H = np.where(Z > 60, gaussian_filter(H, .8), gaussian_filter(H, .8)*(1-smooth(12, 4, np.abs(Z-7)))+H*smooth(12, 4, np.abs(Z-7))); return X, Z, H, S
def bilinear(A, x, z): return map_coordinates(A, [np.asarray(z)-Z0-.5, np.asarray(x)-X0-.5], order=1, mode="nearest")
def colours(p, land, X, Z, H, S):
    """The colour of the snow at every spot: the painter's where he could see it, and elsewhere what he used on slopes like it."""
    sm = cv2.GaussianBlur(cv2.resize(land, (p.W, p.H), interpolation=cv2.INTER_AREA), (0, 0), 2.2).astype(np.float32); y = HOR-(H-EYE)/np.maximum(Z, 1)*F; x = 800+X/np.maximum(Z, 1)*F; xi, yi = np.clip(x, 0, p.W-1).astype(np.float32), np.clip(y, 0, p.H-1).astype(np.float32); seen = (Z > 7.4) & (x > 2) & (x < p.W-3) & (y > 0) & (y < p.H-2)
    U = np.linspace(-.63, .63, 900); zz = np.arange(8, 520, .5); hh = bilinear(H, U[None]*zz[:, None], np.repeat(zz[:, None], 900, 1)); yy = HOR-(hh-EYE)/zz[:, None]*F; low = np.minimum.accumulate(yy, 0); vis = smooth(3.5, .5, yy-low)      # visible: nothing nearer stands higher in the picture
    slope = np.gradient(-yy, axis=0)/.5*zz[:, None]/60; vis *= smooth(.0, .05, slope)
    w = np.where(seen, map_coordinates(vis.astype(np.float32), [(np.clip(Z, 8, 519)-8)/.5, (np.clip(X/np.maximum(Z, 1), -.63, .63)+.63)/1.26*899], order=1), 0)*smooth(0, 60, np.minimum(x, p.W-x)); own = cv2.remap(sm, xi, yi, cv2.INTER_LINEAR)
    Hs = gaussian_filter(H, 5); gz, gx = np.gradient(Hs); n = np.stack([-gx, np.ones_like(gx), -gz], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); li = np.array([-.55, .62, -.56]); li /= np.linalg.norm(li); lit = n@li; cur = gaussian_filter(H, 6)-gaussian_filter(H, 22); rel = H-P(150)
    feat = np.stack([np.clip(rel/45, 0, 2.6), lit*3.2, np.clip(cur/7, -1, 1)*.9], -1); mt = S > .75; src = mt & (w > .9); idx = np.flatnonzero(src); idx = rng3(3).choice(idx, min(9000, len(idx)), replace=False); T = cKDTree(feat.reshape(-1, 3)[idx]); todo = np.flatnonzero(S > .02); _, nb = T.query(feat.reshape(-1, 3)[todo], k=60, workers=4); syn = np.zeros_like(own); syn.reshape(-1, 3)[todo] = own.reshape(-1, 3)[idx][nb].mean(1)
    syn = np.stack([gaussian_filter(syn[..., c]*(S > .02), 3)/np.maximum(gaussian_filter((S > .02).astype(float), 3), .02) for c in range(3)], -1); rows = np.median(sm[:, 420:1150], axis=1); rows = np.stack([gaussian_filter(rows[:, c], 9) for c in range(3)], -1)
    ry = np.clip(np.where(Z > 8, HOR+(EYE-P(np.clip(Z, 8, 174)))/np.clip(Z, 8, 174)*F, 1330), 878, 1390); wood = smooth(16, -4, Z); ry = np.where(Z < 60, ry-wood*(60+110*np.clip(blotch(X, Z, 13, 8)*.5+.3, 0, 1)+210*smooth(55, 150, np.hypot(X, Z+10)+18*blotch(X, Z, 30, 5))), ry); ry = np.clip(ry, 916, 1380); plain = np.stack([np.interp(ry, np.arange(p.H), rows[:, c]) for c in range(3)], -1)
    s = smooth(0, 1, S)[..., None]; inv = plain*(1-s)+syn*s; ok = (w > .5).astype(np.float32)[..., None]; D = (own-inv)*ok; left = 1.; add = 0.
    for sg, r in ((3, .9), (8, .8), (20, .6), (45, .35)): b = cv2.GaussianBlur(ok[..., 0], (0, 0), sg)[..., None]; q = cv2.GaussianBlur(D.astype(np.float32), (0, 0), sg)/np.maximum(b, 1e-4); t = np.clip(b*3, 0, 1)*r; add = add+left*t*q; left = left*(1-t)
    inv = inv+add; w = gaussian_filter(w, 1.)[..., None]; return np.clip(inv*(1-w)+own*w, 0, 255), w[..., 0], lit
if __name__ == "__main__":
    p, d = prepare(); X, Z, H, S = heights(); T, w, lit = colours(p, d["land"], X, Z, H, S)
    gz, gx = np.gradient(H); sh = np.clip(.55+.5*(gx*.7-gz*-.7)/np.sqrt(1+gx**2+gz**2), 0, 1.2); print("height", H.min().round(2), H.max().round(1), "steepest", np.hypot(gx, gz).max().round(2))
    cv2.imwrite(f"{HERE}/build/map.png", np.hstack([np.clip(H/160*255, 0, 255)[::-1, :, None].repeat(3, 2), (sh*200)[::-1, :, None].repeat(3, 2), T[::-1], (w*255)[::-1, :, None].repeat(3, 2)]).clip(0, 255).astype(np.uint8))
