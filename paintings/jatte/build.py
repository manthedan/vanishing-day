"""Stage 2: bodies for the people, depths for the paint, and the files that are served. Run masks.py, stage1.py and bathers.py first (they keep their results in build/)."""
from bathers import *; import island; from PIL import Image; from scipy.sparse import coo_matrix; from scipy.sparse.linalg import spsolve
def cushion(m):
    """Height in pixels of something round blown up inside the outline m: a strip becomes a pipe, a disc a ball."""
    idx = -np.ones(m.shape, int); ys, xs = np.where(m); n = len(ys); idx[ys, xs] = np.arange(n); r, c, v = [np.arange(n)], [np.arange(n)], [np.full(n, 4.)]
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        yy, xx = ys+dy, xs+dx; ok = (yy >= 0) & (yy < m.shape[0]) & (xx >= 0) & (xx < m.shape[1]); j = np.full(n, -1); j[ok] = idx[yy[ok], xx[ok]]; g = j >= 0; r.append(np.where(g)[0]); c.append(j[g]); v.append(np.full(g.sum(), -1.))
    u = spsolve(coo_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(c))), shape=(n, n)).tocsc(), np.ones(n)); out = np.zeros(m.shape); out[ys, xs] = np.sqrt(np.maximum(2*u, 0)); return out
def body(full, f, z, F, foot, box, S=2):
    """Half thickness in metres on a grid over the outline, and which cells of the grid to draw."""
    m = full[::S, ::S].copy(); h, w = m.shape; per = z/F
    if f["mode"] == "dome":
        t = np.zeros((h, w))
        for y in range(h):
            xs = np.where(m[y])[0]
            if len(xs) > 2: a, b = xs.min(), xs.max(); q = (np.arange(w)-(a+b)/2)/((b-a)/2+.5); t[y] = np.sqrt(np.maximum(1-q*q, 0))*(b-a)/2
        t = cv2.GaussianBlur(t, (0, 0), 1.2)*(m > 0)*per*f["deep"]
    else:
        k = max(1., max(h, w)/230); s = cv2.resize(m.astype(np.float32), (round(w/k), round(h/k)), interpolation=cv2.INTER_AREA) > .4; P = 0
        if "foot" in f or "water" in f:                                 # skirts, legs and trunks go straight down into the grass instead of closing up like a cushion
            P = int(min(s.shape[1]*.5, 40)); s = np.pad(s, ((0, P), (0, 0))); base = s.shape[0]-P
            for x in range(s.shape[1]):
                ys = np.where(s[:base, x])[0]
                if len(ys) and ys.max() > (foot-box[1])/k-max(5, .05*base): s[ys.max():ys.max()+P, x] = True
        T = 0
        if f.get("top") or f.get("up"): T = 30; s = np.pad(s, ((T, 0), (0, 0))); s[:T] = s[T+2:T+7].any(0)
        t = cushion(s)[T:s.shape[0]-P]*k if s.any() else np.zeros((h, w)); t = cv2.resize(t.astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)*per; d = f["deep"]; t = d*np.tanh(t/d)
    size = np.sqrt((m > 0).sum()); g = int(np.clip(round(size/(38 if f['mode'] == 'dome' else 19)), 1, 9)); H, W = -(-h//g)+1, -(-w//g)+1; pad = np.zeros((H*g, W*g)); pad[:h, :w] = t; grid = cv2.GaussianBlur(pad, (0, 0), .5+g*.15)[::g, ::g]; mm = np.zeros((H*g, W*g), np.uint8); mm[:h, :w] = cv2.dilate(m, np.ones((3, 3), np.uint8)); cells = mm.reshape(H, g, W, g).max((1, 3))
    c = np.pad(cells[:H-1, :W-1] > 0, 1).astype(int); near = c[:-1, :-1]+c[1:, :-1]+c[:-1, 1:]+c[1:, 1:]; rim = (near > 0) & (near < 4)                 # the corners along the rim are pulled in to the outline itself
    fat = np.zeros((H*g+1, W*g+1), np.uint8); fat[:h, :w] = cv2.dilate(m, np.ones((3, 3), np.uint8)); _, lab = cv2.distanceTransformWithLabels(1-(fat > 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(fat > 0); at = np.zeros((lab.max()+1, 2)); at[lab[ys, xs]] = np.column_stack([xs, ys])
    jj, ii = np.where(rim); to = at[lab[jj*g, ii*g]]; snap = np.clip(np.round((to-np.column_stack([ii*g, jj*g]))/g*64), -127, 127).astype(np.int8); return g, grid, cells, snap
def back_of(n, c):
    """The far side of somebody the painter saw from the front (or from behind): the same outline and brushwork, other colours."""
    im = c["img"].astype(np.float32); f = im.shape[1]/(c["box"][2]-c["box"][0]); low = cv2.GaussianBlur(im[..., :3], (0, 0), 5); fine = im[..., :3]-low; yy, xx = np.mgrid[0:im.shape[0], 0:im.shape[1]]; yy = yy/f+c["box"][1]; xx = xx/f+c["box"][0]
    def dab(w, bgr): w = np.clip(w, 0, 1)[..., None]; low[:] = low*(1-w)+np.array(bgr, np.float32)*w
    ell = lambda x, y, a, b, s=.18: np.clip((1-np.hypot((xx-x)/a, (yy-y)/b))/s, 0, 1)
    if n == "child": dab(ell(718, 447, 18, 24, .45)*.86, (74, 104, 142)); dab(ell(718, 424, 26, 11, .4), (150, 176, 190))                            # hair down her back
    if n == "lady": dab(ell(787, 247, 17, 24), (58, 66, 104)); dab(ell(787, 270, 16, 9), (70, 74, 110))
    if n == "nurse":                                                                                                  # we see her back; here is her face, her apron, her hands
        box = lambda x0, x1, y0, s: np.clip((xx-x0)/s, 0, 1)*np.clip((x1-xx)/s, 0, 1)*np.clip((yy-y0)/s, 0, 1); dab(box(408, 462, 474, 9)*.8, (186, 190, 190)); dab(ell(434.5, 455, 20, 20), (150, 170, 176)); dab(ell(434.5, 457, 11.5, 14), (120, 146, 190)); [dab(ell(434.5+q, 454.5, 2.6, 1.9, .9)*.6, (96, 96, 120)) for q in (-4.4, 4.4)]; dab(ell(434.5, 464, 3.4, 1.4, .9)*.6, (96, 100, 168)); dab(ell(435, 516, 20, 7, .5)*.9, (126, 150, 190)); dab(box(404, 466, 520, 10)*.55, (205, 208, 206))
    if n in ("edgeshade", "fallenshade"):                                                                              # only their edge is in the picture: the rest gets cloth, ribs and a side in the light
        x0, x1 = (1552, 1757) if n == "edgeshade" else (1490, 1673); u = (xx-x0)/(x1-x0); mine = np.clip((xx-1572)/22, 0, 1); old = dab; dab = lambda w, bgr: old(np.clip(w, 0, 1)*mine, bgr); dab(np.clip((u-.45)/.5, 0, 1)*.55, (104, 74, 112)); dab(np.clip((.55-u)/.5, 0, 1)*.60, (66, 112, 205)); dab(ell(x0+.5*(x1-x0), 360 if n == "edgeshade" else 590, 60, 40, .9)*.4, (80, 130, 196))
        ax, ay = (1654.5, 332) if n == "edgeshade" else (1492, 634); ang = np.arctan2(yy-ay, xx-ax); r = np.hypot(xx-ax, yy-ay)
        for a in (np.pi*np.array([.12, .27, .42, .58, .73, .88]) if n == "edgeshade" else np.array([-.62, -.42, -.22])): dab((1-np.clip(np.abs(ang-a)*r/2.2, 0, 1))*.65, (62, 52, 92))
    return np.dstack([np.clip(low+fine, 0, 255), im[..., 3]]).astype(np.uint8)
def pack(items, SW, gap=4):
    order = sorted(range(len(items)), key=lambda i: -items[i].shape[0]); x = y = row = 0; pos = {}
    for i in order:
        h, w = items[i].shape[:2]
        if x+w+gap > SW: x, y, row = 0, y+row, 0
        pos[i] = (x+gap//2, y+gap//2); x += w+gap; row = max(row, h+gap)
    return pos, -(-(y+row)//4)*4
if __name__ == "__main__":
    s1 = pickle.load(open(f"{ROOT}/paintings/jatte/build/stage1.pkl", "rb")); s2 = pickle.load(open(f"{ROOT}/paintings/jatte/build/bathers.pkl", "rb")); p = load(); original = p.full.copy(); p.big, p.cls, p.patched = s1["big"], s1["cls"], s1["patched"]; p.refresh()
    # ---- bodies and cut-outs of both paintings
    figs, imgs, raw, snaps = [], [], b"", b""; order = [("a", n, s1["cut"][n], F[n], land.stands(F[n]), land.F, 1.) for n in F]+[("b", n, s2["cut"][n], B[n], B[n]["z"], land.F2, .5) for n in B]
    for w, n, c, f, z, FF, sc in order:
        g, t, cells, snap = body(c["full"], f, z, FF, f.get("foot", f.get("water", 0)), c["box"]); top = max(t.max(), 1e-3); raw += (np.clip(np.round(t/top*127), 0, 127).astype(np.uint8)*2+(cells > 0)).astype(np.uint8).tobytes()
        at = len(snaps)//2; snaps += snap.tobytes(); im = c["img"] if n not in ("edgeshade", "fallenshade") else back_of(n, c); im = im if sc == 1 else cv2.resize(im, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA); imgs.append(im); figs.append(dict(n=n, w=w, foot=round(f.get("foot", f.get("water", 0))), z=round(float(z), 3), box=[round(v, 1) for v in c["box"]], g=g, nx=t.shape[1], ny=t.shape[0], top=round(float(top), 4), rim=at))
    for n in ("child", "lady", "nurse"): imgs.append(back_of(n, s1["cut"][n])); figs.append(dict(back=n))
    for i, im in enumerate(imgs): al = im[..., 3:].astype(np.float32)/255; core = cv2.erode((im[..., 3] > 200).astype(np.uint8), np.ones((5, 5), np.uint8)); core = core if core.sum() > 30 else (im[..., 3] > 120).astype(np.uint8); _, lab = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(core); near = np.zeros((lab.max()+1, 3), np.uint8); near[lab[ys, xs]] = im[ys, xs, :3]; q = cv2.GaussianBlur(near[lab], (0, 0), 1.2); imgs[i] = np.where(im[..., 3:] < 40, np.dstack([q, im[..., 3]]), im)      # round the outside the colours of the figure itself go on
    SW = 4096; pos, SH = pack(imgs, SW); sheet = np.zeros((SH, SW, 4), np.uint8)
    for i, im in enumerate(imgs): (x, y), (h, w) = pos[i], im.shape[:2]; sheet[y:y+h, x:x+w] = im; figs[i]["uv"] = [x, y, w, h]
    Image.fromarray(cv2.cvtColor(sheet, cv2.COLOR_BGRA2RGBA)).save(f"{p.web}/figures.webp", quality=73, method=5, exact=True); open(f"{p.web}/relief.bin", "wb").write(raw+snaps); print("figures", len(figs), "sheet", sheet.shape, "grid points", len(raw))
    for f in [f for f in figs if "back" in f]: next(q for q in figs if q.get("n") == f["back"])["ub"] = f["uv"][:2]
    figs = [f for f in figs if "n" in f]; Image.fromarray(cv2.cvtColor(island.plan(p.cls), cv2.COLOR_BGR2RGB)).save(f"{p.web}/map.png", optimize=True)
    # ---- the paint of the empty island, pushed back to its place
    st = p.find_strokes(size=1.02); x, y, kd = st[:, 0], st[:, 1], st[:, 5].astype(int); up = np.abs(np.sin(st[:, 2]))*st[:, 3]/2+np.abs(np.cos(st[:, 2]))*st[:, 4]/2; rng = np.random.default_rng(2); r = rng.random(len(x)); z = np.full(len(x), 700.)
    m = np.isin(kd, (SUN, SHADE, SAND, 15)); z[m] = land.ground_depth(x[m], np.maximum(y[m]-up[m]*.8, HOR+2)); m = kd == WATER; z[m] = np.minimum((1.6-land.WATER_Y)*land.F/np.maximum(y[m]-up[m]*.6-HOR, .5), 326); m = kd == FAR; z[m] = 330+3*r[m]
    m = kd == LEFT; q = np.hypot((x-400)/230, (y-90)/150); z[m] = (8.8-1.1*np.sqrt(np.clip(1-q*q, 0, 1))+.5*r)[m]; m = kd == MID; z[m] = (np.interp(x, [600, 900, 1010, 1290], [25, 25, 32, 38])+3*(r-.5))[m]
    edge = np.interp(x, [1236, 1262, 1290, 1318, 1360, 1600], [222, 264, 312, 344, 357, 357]); m = kd == WOOD; z[m] = (np.minimum(1.6*land.F/(edge-HOR), 60)+.6+1.2*r)[m]; m = kd == EDGE; z[m] = p.ZC+.012
    for k, foot in s1["feet"]: m = kd == k; z[m] = land.stands(dict(foot=foot, polys=[[(float(x[m].mean()), foot)]], line=[])) if m.any() and foot > 262 and k != 25 else (60 if k in (25,) else 90)
    p.canvas(z)
    q = s2; p2 = paint2(); big = q["big"].astype(np.float32); k = big.shape[1]/1600; fine = big-cv2.GaussianBlur(big, (0, 0), 5*k); soft = cv2.GaussianBlur(np.abs(fine).mean(2), (0, 0), 7*k); water = cv2.resize((q["cls"] == 7).astype(np.float32), big.shape[1::-1]); X, Y, A, C = [int(v*k) for v in (1010, 420, 540, 170)]; t = fine[Y:Y+C, X:X+A]; t = np.hstack([t, t[:, ::-1]]); t = np.vstack([t, t[::-1]]); t = np.tile(t, (-(-big.shape[0]//t.shape[0]), -(-big.shape[1]//t.shape[1]), 1))[:big.shape[0], :big.shape[1]]
    want = float(np.median(soft[Y:Y+C, X:X+A])); add = np.clip(1.15-soft/want, 0, 1)*water; print("grain given back to", round(float((add > .3).mean()*100), 1), "% of the second picture"); p2.big, p2.cls = np.clip(big+t*add[..., None]*1.5, 0, 255).astype(np.uint8), q["cls"]; p2.refresh(); st = p2.find_strokes(size=1.25); up = np.abs(np.sin(st[:, 2]))*st[:, 3]/2+np.abs(np.cos(st[:, 2]))*st[:, 4]/2; zz = z2(p2, st[:, 0], st[:, 1]-up*.7, st[:, 5].astype(int)); o = np.argsort(st[:, 6], kind="stable")
    a = np.mod(st[:, 2]+np.pi, 2*np.pi); np.column_stack([(st[:, 0]+64)*32, (st[:, 1]+64)*32, a*10000, st[:, 3]*64, st[:, 4]*64, np.log2(zz)*6000, st[:, 5]*256+st[:, 6]])[o].round().clip(0, 65535).astype("<u2").tofile(f"{p.web}/bathers.bin")         # seven small numbers for each stroke
    Image.fromarray(cv2.cvtColor(cv2.resize(p2.big, (2400, round(2400*p2.H/1600)), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)).save(f"{p.web}/bathers.webp", quality=74, method=5)
    p.sprites = []; p.export(thumb=original, scene=dict(figs=figs, trees=island.TREES, leaves=island.leaves(), more=island.MORE, F2=land.F2, H2=p2.H, wood=[[z, float(island.wood_edge(z))] for z in (-60, -40, -20, 0, 8, 14, 18.5, 20.4, 23, 30, 45, 60, 80)])); os.remove(f"{p.web}/painting.jpg"); Image.fromarray(cv2.cvtColor(p.big, cv2.COLOR_BGR2RGB)).save(f"{p.web}/painting.webp", quality=69, method=5)
    os.system(f"ls -la {p.web}")
