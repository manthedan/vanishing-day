"""Four of Monet's canvases, one field. python3 build.py  (labels and outlines: prep.py, label.py; where everybody stands: layout.py)"""
from label import *
import shutil, gc
from PIL import Image
RH, RT, RB = 170., 56., 54.                                   # how far off, from the middle of the field: hills, trees, farm buildings
SUN = dict(summer=(-14, 36), frost=(-84, 13), gold=(-7, 27), violet=(-5, 34))       # where the sun is, seen from where Monet stood (degrees to the right of the middle of the picture, height), read off the shadows
SMOOTH = lambda a, s: gaussian_filter(np.asarray(a, float), s)
WEB = f"{ROOT}/web/worlds/stacks"; W = {}


# ---------- places ----------
def here(p, X, Z):                                             # the field -> the painter's own view (right, ahead)
    s = p.q["site"]; c, t = np.cos(s["yaw"]), np.sin(s["yaw"]); a, b = X-s["x"], Z-s["z"]; return a*c-b*t, a*t+b*c
def there(p, x, z): s = p.q["site"]; c, t = np.cos(s["yaw"]), np.sin(s["yaw"]); return x*c+z*t+s["x"], -x*t+z*c+s["z"]
def ring(p, x, R):                                             # how far ahead something R metres from the middle of the field is, seen in column x
    mx, mz = here(p, *C); d = (np.asarray(x, float)-800)/p.F; a, b, c = d*d+1, -2*(d*mx+mz), mx*mx+mz*mz-R*R; return (-b+np.sqrt(b*b-4*a*c))/(2*a)
def profile(u): return np.where(u < 0, .88, np.where(u < .35, .88+.10*u/.35, np.where(u < .37, 1.0, np.clip(1.02*(1-(u-.36)/.66), .05, 1))))      # half width of a stack at height u (0 foot, 1 tip), as a share of its widest
def stack_z(p, x, y, k):
    s = p.q["AB"[k]]; zc = s["z"]; z = np.full(len(x), zc)
    for _ in range(12): Y = p.eye+(p.hor-y)/p.F*z; r = s["R"]*profile(Y/s["top"]); d = (x-800)/p.F*z-s["x"]; z = zc-np.sqrt(np.maximum(r*r-d*d, (.12*r)**2))
    return np.minimum(z, p.ground_z(x, y, far=100.)-.04)
def depth(p, x, y, kind):
    z = np.minimum(p.ground_z(x, y, far=100.), ring(p, x, RT)-1.5); z = np.where(kind == Q.HILL, ring(p, x, RH), np.where(kind == Q.TREE, ring(p, x, RT), np.where(kind == Q.HOUSE, ring(p, x, RB), z))); z[kind == Q.SKY] = 230
    for k, v in ((0, Q.A), (1, Q.B)): m = kind == v; z[m] = stack_z(p, x[m], y[m], k)
    return z


# ---------- each canvas ----------
def groups(n, c):                                              # which strokes to cut from which picture: 512 in all
    k, L, a, b = c["kind"], c["L"], c["a"], c["b"]; st = (k == Q.A) | (k == Q.B); f, sh, sky = k == Q.FIELD, k == Q.SHADE, k == Q.SKY; bk = (k == Q.TREE) | (k == Q.HILL) | (k == Q.HOUSE)
    if n == "summer": return dict(f0a=(f & (L > 74) & (b > 14) & (a < 4), 15), f0b=(f & (L > 66) & (a > 6), 18), f0c=(f & (a < -3) & (L < 76), 14), sh0=(sh & (b < 4) & (c["x"] > 600), 14), hay0=(st & (L < 52), 22), lit0=(st & (a > 14) & (b > 14) & (L > 50), 14), bk0=(bk, 28), sky0=(sky, 18))
    if n == "frost": return dict(f1a=(f & (a > 5) & (L > 66), 15), f1b=(f & (b < 2) & (L > 62), 15), f1c=(f & (b > 14), 8), sh1=(sh, 10), hay1=(st & (a < 16) & (L < 62), 22), lit1=(st & (a > 16) & (b > 20), 18), bk1=(bk, 20), sky1=(sky, 16))
    if n == "gold": return dict(f2a=(f & (L > 70), 20), f2b=(f & (b < 2), 12), f2c=(f & (b > 24) & (L < 72), 5), sh2=(sh, 14), hay2=(st & (L < 45) & (b > 0), 20), lit2=(st & (b < -4), 16), bk2=(bk, 20), sky2=(sky, 14))
    return dict(f3a=(f & (L > 78), 20), f3b=(f & (b < -6), 12), f3c=(f & (b > 10), 8), sh3=(sh, 12), hay3=(st & (b > 4), 20), lit3=(st & (b < -4), 16), bk3=(bk, 22), sky3=(sky, 14))
def canvas(n):
    p = W[n]; big = n == "summer"; st = p.find_strokes(size=.9 if big else 1., layers=((32, 200, 58, 60, 24), (19, 150, 32, 36, 13), (14, 90, 20, 26, 9)) if big else ((32, 200, 60, 60, 24), (19, 130, 30, 32, 11)), sig=7.)
    x, y, kind = st[:, 0], st[:, 1], st[:, 5].astype(int); z = depth(p, x, y, kind)
    m = np.isin(p.cls, (Q.A, Q.B)).astype(np.uint8); out, inn = cv2.distanceTransform(1-m, cv2.DIST_L2, 5), cv2.distanceTransform(m, cv2.DIST_L2, 5); like = np.abs(p.small.astype(float)-p.bare_soft).mean(2) < 20      # like: looks like the country, not like straw
    near, over = np.full(len(x), 1e3), np.zeros(len(x), bool)                 # strokes right behind a stack carry a little of its rim, strokes on its outline a little of the country: both go as soon as you step aside (kind 12)
    for t in np.linspace(-.5, .5, 7):
        for w in (-.35, 0, .35):
            c, s = np.cos(st[:, 2]), np.sin(st[:, 2]); u, v = np.clip(x+c*st[:, 3]*t-s*st[:, 4]*w, 0, p.W-1).astype(int), np.clip(y+s*st[:, 3]*t+c*st[:, 4]*w, 0, p.H-1).astype(int); near = np.minimum(near, out[v, u]-st[:, 4]*.15); over |= (out[v, u] > 2) | ((inn[v, u] < 26) & like[v, u])
    near = (near < 18) & np.isin(kind, (Q.SKY, Q.HILL, Q.TREE, Q.HOUSE)); over &= np.isin(kind, (Q.A, Q.B)); print(n, "right behind the stacks", near.sum(), "on their outline", over.sum(), "of", np.isin(kind, (Q.A, Q.B)).sum()); rim = np.isin(kind, (Q.A, Q.B)) & (inn[np.clip(y, 0, p.H-1).astype(int), np.clip(x, 0, p.W-1).astype(int)] < 24); kind = np.where(near | over, 12, np.where(rim, 13, kind)); p.canvas(z, kind)      # 13: the rest of a stack's rim, which goes early
    if not big:                                               # the other three go as small packed files: 7 numbers of 16 bits a stroke
        o = np.argsort(st[:, 6], kind="stable"); s = st[o]; pack = np.stack([s[:, 0]*20, s[:, 1]*20, (s[:, 2] % np.pi)*10000, s[:, 3]*20, s[:, 4]*20, z[o]*100, kind[o]*16+s[:, 6]], 1); np.clip(np.round(pack), 0, 65535).astype("<u2").tofile(f"{WEB}/{n}.bin")
        cv2.imwrite(f"{WEB}/{n}.jpg", p.big, [cv2.IMWRITE_JPEG_QUALITY, 82])
    p.library(groups(n, p.candidates(n=70000, sig=7., min_len=30, max_len=150, max_wid=26, aspect=(2.2, 9))), cell=(384, 72), cols=10, calm=("sky", "hay", "lit", "bk", "sh", "f"), apart=16)
    for a in ("sm", "th", "co", "C", "_key"): p.__dict__.pop(a, None)
    gc.collect()
def tame(atlas, sheet):
    """A few straw strokes are cut across a glint and come out like marble. Swap those for the calm stroke of their group nearest in colour."""
    S = atlas["strokes"]; g = cv2.cvtColor(sheet[..., :3], cv2.COLOR_BGR2GRAY).astype(float); al = sheet[..., 3] > 128; n = 0
    for k, (i, m) in atlas["ranges"].items():
        if k[:3] not in ("hay", "lit", "sky"): continue
        sd = np.array([g[y:y+h, x:x+w][al[y:y+h, x:x+w]].std() for x, y, w, h in (map(int, S[j][:4]) for j in range(i, i+m))]); dark = np.array([np.median(v := cv2.GaussianBlur(g[y:y+h, x:x+w], (0, 0), 1.6)[al[y:y+h, x:x+w]])-np.percentile(v, .5) for x, y, w, h in (map(int, S[j][:4]) for j in range(i, i+m))]); ok = (sd < 1.45*np.median(sd)) if k[:3] != "sky" else (dark < max(14, 1.6*np.median(dark))); print(k, dark.round().astype(int).tolist() if k[:3] == "sky" else "", (~ok).sum()); rgb = np.array([S[j][4:7] for j in range(i, i+m)], float)
        for j in np.where(~ok)[0]: S[i+j] = list(S[i+int(np.where(ok)[0][np.abs(rgb[ok]-rgb[j]).sum(1).argmin()])]); n += 1
    print("strokes swapped", n); return atlas
def bare(p):
    """The picture without its stacks and without their shadows: the ground colour everywhere, 1600 wide."""
    m = np.isin(p.cls, (Q.A, Q.B, Q.SHADE)); m = cv2.dilate(m.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0; kinds = p.scene_cls.copy(); f = f"{p.build}/bare.png"; key = hashlib.md5(m.tobytes()+kinds.tobytes()).hexdigest()
    if os.path.exists(f) and open(f+".key").read() == key: return cv2.imread(f)
    t = copy.copy(p); t.big, t.K, t.cls, t.patched = p.small.copy(), 1., kinds, p.patched.copy(); t.heal(m, patch=34, tries=140, reach=420); cv2.imwrite(f, t.small); open(f+".key", "w").write(key); return t.small


# ---------- the country round about ----------
AZ = np.radians((np.arange(1024)+.5)/1024*360-180)            # 1024 directions round the middle of the field, 0 = the way you came in, positive = right
def skyline_of(key, R):
    """Height of the hills (or trees) all the way round, as each picture has it where it looks, joined up in between."""
    got, w = np.zeros(1024), np.zeros(1024)
    for n, p in W.items():
        x = np.arange(6, 1594.); y = p.skyline[6:1594] if key == "hill" else p.treeline[6:1594]; z = ring(p, x, R); X, Z = there(p, (x-800)/p.F*z, z); h = p.eye+(p.hor-y)/p.F*z; a = np.arctan2(X-C[0], Z-C[1]); i = ((np.degrees(a)+180)/360*1024).astype(int) % 1024
        if key == "tree" and n == "violet": h = h*.62+1.2      # that day the wood stood tall in the mist: partly hill
        v = np.minimum(1, np.minimum(x, 1600-x)/160)+.02; np.add.at(got, i, h*v); np.add.at(w, i, v)
    ok = w > 0; base = np.interp(np.arange(1024*3), np.where(np.tile(ok, 3))[0], np.tile(np.where(ok, got/np.maximum(w, 1e-6), 0), 3)[np.tile(ok, 3)])[1024:2048]; r = np.random.default_rng(3); nz = sum(gaussian_filter(r.normal(size=1024), s, mode="wrap")*a*np.sqrt(s) for s, a in (((2, .5), (5, 1.), (14, 1.2)) if key == "tree" else ((14, 1.8), (50, 3.5))))
    return base+nz*(1.6 if key == "tree" else 1.)*(1-np.clip(SMOOTH(w > 0, 6), 0, 1))
def band(p, tops, R, T=48):
    """Colours of a belt of country, 1024 directions by T heights: straight from the picture where it looks, and beyond its edges the picture carried on, mirrored like a folding screen."""
    t = (np.arange(T)+.5)/T; A, V = np.meshgrid(AZ, t); H = tops[None]*V; nz = [gaussian_filter(np.random.default_rng(i+int(R)).normal(size=(1, 1024)), (0, 22), mode="wrap") for i in (1, 2)]; W2 = (nz[0]/nz[0].std()*.05+nz[1]/nz[1].std()*np.sin(6*V)*.02); x, z = here(p, C[0]+R*np.sin(A), C[1]+R*np.cos(A)); z = np.where(z < 1, 1, z); u, v = 800+x/z*p.F, p.hor-(H-p.eye)/z*p.F; inn = (z > 5) & (u > 24) & (u < 1576)
    span = 2*np.arctan(776/p.F); rel = (A-p.q["site"]["yaw"]+np.pi) % (2*np.pi)-np.pi; q = rel/span+.5; q = q+W2*np.clip((np.abs(q-.5)-.5)*8, 0, 1); q = np.abs((q+1) % 2-1); fold = 800+np.tan((q-.5)*span)*p.F; top = p.skyline if R == RH else p.treeline; i = np.clip(fold, 6, 1593).astype(int); lo, hi = p.footline[i], top[i]
    if R == RH and p is not W["violet"]: lo = np.maximum(np.minimum(lo, p.treeline[i])-5, hi+4); inn &= v < p.treeline[np.clip(u, 0, 1599).astype(int)]-5      # hills only: what stands before them is not theirs
    v2 = lo+(hi-lo)*V
    U, Y = np.where(inn, u, i).astype(int), np.clip(np.where(inn, v, v2), 0, p.H-1).astype(int); return p.bare_far[Y, U]


# ---------- the stacks, unrolled ----------
MA, MT = 160, 64                                               # directions round the stack (0 = +z, a quarter = +x), and up its side from foot to tip
UP = np.concatenate([np.linspace(0, .35, 24, endpoint=False), np.linspace(.36, 1, 40)])       # height of each row
def unroll(p, k, n):
    """What colour a stack is all round, for one season: from the canvas where Monet saw it, folded over about the sun where he did not, and in sunlight where only the sun saw it."""
    q = p.q["AB"[k]]; a = (np.arange(MA)+.5)/MA*2*np.pi-np.pi; A, U = np.meshgrid(a, UP); s = p.q["site"]; ae = np.arctan2(s["x"]-q["wx"], s["z"]-q["wz"]); rel = (A-ae+np.pi) % (2*np.pi)-np.pi
    r = profile(U)*q["R"]; cx, base, eave, tip, half = layout.SEEN[n][1+k]; m = p.cls == (Q.A, Q.B)[k]
    y = base+(tip-base)*np.interp(U, [0, .36, 1], [.02, (base-eave)/(base-tip), .985]); x = np.zeros_like(y)
    for j in range(MT):
        w = np.where(m[int(y[j, 0])])[0]; hw = half*profile(UP[j]); l, h = (max(w.min(), cx-hw*1.12), min(w.max(), cx+hw*1.12)) if len(w) else (cx-hw, cx+hw)
        if n in ("gold", "violet") and k == 0: l, h = (min(l, cx-hw*.9), max(h, cx+hw*.9))
        x[j] = (l+h)/2-(h-l)/2*np.sin(rel[j])*.94
    xi, yi = np.clip(x, 0, 1599).astype(int), np.clip(y, 0, p.H-1).astype(int); ok = (np.abs(rel) < np.radians(84)) & m[yi, xi]; col = cv2.GaussianBlur(cv2.medianBlur(p.small, 9), (0, 0), 1.6)[yi, xi].astype(float); out = col.copy(); sun = s["yaw"]+np.radians(SUN[n][0]); lit = np.cos(A-sun); rng = np.random.default_rng(4+k)
    for j in range(MT):
        good = np.where(ok[j])[0]
        if len(good) == 0: good = np.where(ok[min(j+3, MT-1)] | ok[max(0, j-3)])[0]
        for i in np.where(~ok[j])[0]:
            f = 2*sun-a[i]; c = np.abs((a[good]-f+np.pi) % (2*np.pi)-np.pi); g = good[c.argmin()] if c.min() < .12 else good[np.argsort(np.abs(lit[j, good]-lit[j, i])+rng.random(len(good))*.25)[0]]; out[j, i] = col[j, g]
    return out, ok, lit, A
def stacks():
    """The unrolled stacks, 4 seasons x 2 stacks. The sunlit side nobody painted in summer and in snow is laid in with the lit colours of the frost picture and of the lit field."""
    got = {(n, k): unroll(W[n], k, n) for n in NAMES for k in (0, 1)}; rows = []; rng = np.random.default_rng(9)
    fire = {k: got["frost", k] for k in (0, 1)}
    for n in NAMES:
        row = []
        for k in (0, 1):
            col, ok, lit, A = got[n, k]; col = col.copy()
            if n != "frost":
                fc, fok, fl, _ = fire[k]; sunny = np.clip((lit-.05)/.55, 0, 1)*(~ok); p = W[n]; fld = p.bare_soft[p.cls == Q.FIELD]; fld = fld[np.argsort(fld.sum(1))][int(len(fld)*.55):]
                for j in range(MT):
                    src = np.where(fok[j] & (fl[j] > .35))[0]; src = src if len(src) else np.where(fl[j] > .5)[0]
                    for i in np.where(sunny[j] > .02)[0]:
                        f = fc[j, rng.choice(src)]; straw = np.array((118, 190, 238.)); roof = UP[j] > .36
                        if n == "summer": c = f*.45+straw*.55 if roof else f*.7+np.array((110, 160, 226.))*.3
                        else: snow = fld[rng.integers(len(fld))].astype(float); c = (snow if rng.random() < (.72 if n == "gold" else .6) else f*.6+np.array((120, 160, 205.))*.4) if roof else f*.55+col[j, i]*.25+np.array((130, 160, 215.))*.2
                        w = sunny[j, i]; col[j, i] = col[j, i]*(1-w)+c*w
            row.append(np.clip(col, 0, 255))
        rows.append(np.hstack(row))
    return np.vstack(rows).astype(np.uint8)                    # (4 MT) x (2 MA)


# ---------- skies ----------
TONE = dict(summer=((-6, .62), (8, .66), (20, .5), (45, .34), (90, .22)), frost=((-6, .7), (10, .72), (25, .5), (50, .34), (90, .22)), gold=((-6, .7), (12, .66), (30, .5), (90, .36)), violet=((-6, .75), (15, .7), (40, .5), (90, .36)))
GLOW = dict(summer=((222, 236, 246), .45, 24), frost=((130, 182, 248), .92, 30), gold=((150, 206, 244), .62, 24), violet=((214, 216, 248), .6, 26))        # colour (BGR) round the sun, strength, how wide in degrees
def by_height(p, el):
    """The mean colour of the painter's sky at each height above the horizon; above the picture it goes on much as it was going."""
    top = int(p.skyline.min())-6; m = cv2.GaussianBlur(p.small[:top].astype(np.float32), (0, 0), 6); row = m.mean(1); els = np.degrees(np.arctan((p.hor-np.arange(top))/p.F)); e = np.degrees(el)+p.sky_field*4.5; hi = els[0]; e = np.where(e > hi-2, hi-2-np.clip((e-hi+2)*.10, 0, 5), e)
    c = np.stack([np.interp(e, els[::-1], row[::-1, k]) for k in range(3)], -1); return c*(1+.022*p.sky_field[..., None]*np.array((.7, 1., 1.1)))*(1-.10*np.clip((np.degrees(el)-hi)/60, 0, 1))[..., None]
def skies():
    cols, dirs = [], []
    for n, p in W.items():
        web, p.web = p.web, p.build; p.sky(tone=TONE[n], scale=1.7, wobble=((-6, .10), (15, .2), (90, .22)), hold=70, colour=lambda az, el: by_height(p, el)); im = cv2.imread(f"{p.web}/sky.png"); p.web = web; c, d = im[:256].astype(float), im[256:]; az, el = p.sky_dirs(); s = SUN[n]; g, k, wide = GLOW[n]
        cosd = np.sin(el)*np.sin(np.radians(s[1]))+np.cos(el)*np.cos(np.radians(s[1]))*np.cos(az-np.radians(s[0])); ang = np.degrees(np.arccos(np.clip(cosd, -1, 1))); u = 800+np.tan(np.clip(az, -1.4, 1.4))*p.F; v = p.hor-np.tan(el)/np.maximum(np.cos(az), .1)*p.F
        inn = SMOOTH((np.abs(az) < 1.2) & (u > 0) & (u < 1600) & (v > 0), 30); low = np.exp(-np.maximum(np.degrees(el), 0)/16)*np.exp(-(np.degrees((az-np.radians(s[0])+np.pi) % (2*np.pi)-np.pi)/55)**2)
        w = np.clip(k*(np.exp(-(ang/wide)**2)*(1+.12*p.sky_field)+.55*low), 0, .92)*(1-np.clip(inn*1.9, 0, 1))**1.3; c = c*(1-w[..., None])+np.array(g, float)*w[..., None]
        core = np.exp(-(ang/4.2)**4)*(1-np.clip(inn*2, 0, 1)); c = c*(1-core[..., None])+np.array((200, 240, 255.))*core[..., None]
        near = np.exp(-(ang/20)**2)*(1-np.clip(inn*2, 0, 1)); th = .5*np.arctan2(d[..., 1]/127.5-1, d[..., 2]/127.5-1); swirl = np.arctan2(np.degrees(el)-s[1], np.degrees((az-np.radians(s[0])+np.pi) % (2*np.pi)-np.pi))+np.pi/2      # strokes turn round the sun
        c2, s2 = np.cos(2*th)*(1-near)+np.cos(2*swirl)*near, np.sin(2*th)*(1-near)+np.sin(2*swirl)*near; th = .5*np.arctan2(s2, c2) % np.pi; shift = int(round(np.degrees(p.q["site"]["yaw"])/360*1024))
        cols.append(np.roll(c, shift, 1)); dirs.append(np.roll(th, shift, 1)[::2, ::2])
    cv2.imwrite(f"{WEB}/sky.jpg", np.clip(np.vstack(cols), 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92]); cv2.imwrite(f"{WEB}/skydir.png", (np.vstack(dirs)/np.pi*255).astype(np.uint8))


# ---------- all together ----------
if __name__ == "__main__":
    only = sys.argv[1:]
    for n in NAMES: p = W[n] = painting(n)
    for n, p in W.items():
        c = np.full((p.H, p.W), Q.FIELD, np.uint8); yy = np.arange(p.H)[:, None]; c[yy < p.footline] = Q.TREE; c[yy < np.minimum(p.treeline, p.footline)] = Q.HILL; c[yy < p.skyline] = Q.SKY; p.scene_cls = c; b = bare(p); p.bare_soft = cv2.GaussianBlur(b, (0, 0), 1.6); b = cv2.GaussianBlur(b, (0, 0), 1.1).astype(float); p.bare_far = np.clip(b+.45*(b-cv2.GaussianBlur(b, (0, 0), 14)), 0, 255).astype(np.uint8)
    if "maps" not in only:
        for n in NAMES: canvas(n)
        rows = 0; strokes, ranges, sheets = [], {}, []
        for n, p in W.items():
            for r in p.atlas["strokes"]: strokes.append([r[0], r[1]+rows*72, *r[2:]])
            for k, (i, m) in p.atlas["ranges"].items(): ranges[k] = [i+len(strokes)-len(p.atlas["strokes"]), m]
            sheets.append(p.atlas_img); rows += p.atlas_img.shape[0]//72
        sheet = np.vstack(sheets); assert len(strokes) <= 512, len(strokes); atlas = dict(size=[sheet.shape[1], sheet.shape[0]], ranges=ranges, strokes=strokes); print("library", len(strokes), sheet.shape); al = sheet[..., 3:]/255.; cv2.imwrite(f"{HERE}/build/library.png", cv2.resize((128*(1-al)+sheet[..., :3]*al).astype(np.uint8), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
        json.dump(atlas, open(f"{HERE}/build/atlas.json", "w")); Image.fromarray(cv2.cvtColor(sheet, cv2.COLOR_BGRA2RGBA)).save(f"{WEB}/strokes.webp", quality=80, method=5, exact=True)
        p = W["summer"]; cv2.imwrite(f"{WEB}/painting.jpg", p.big, [cv2.IMWRITE_JPEG_QUALITY, 82]); k = 1280/max(p.full.shape[:2]); cv2.imwrite(f"{WEB}/flat.jpg", cv2.resize(p.full, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 85])
    hills, trees = np.maximum(skyline_of("hill", RH), 24), np.maximum(skyline_of("tree", RT), 4.); skies()
    tiles = []                                                 # bare.webp: the four fields without stacks (colour), and how deep inside a stack's outline each spot is (alpha, 2 px a step, 80 = on the outline)
    for n, p in W.items(): m = np.isin(p.cls, (Q.A, Q.B)).astype(np.uint8); m = 160+cv2.distanceTransform(m, cv2.DIST_L2, 5)-cv2.distanceTransform(1-m, cv2.DIST_L2, 5); tiles.append(np.dstack([cv2.resize(p.bare_soft, (640, 448), interpolation=cv2.INTER_AREA), np.clip(cv2.resize(m, (640, 448))/2*1., 0, 255).astype(np.uint8)]))
    t = np.vstack([np.hstack(tiles[:2]), np.hstack(tiles[2:])]); Image.fromarray(cv2.cvtColor(t, cv2.COLOR_BGRA2RGBA)).save(f"{WEB}/bare.webp", quality=88, method=5, exact=True)
    m = np.vstack([np.vstack([band(p, hills, RH), band(p, trees, RT)]) for p in W.values()]); u = stacks(); m = np.vstack([m, np.hstack([u, np.zeros((u.shape[0], 1024-u.shape[1], 3), np.uint8)])]); Image.fromarray(cv2.cvtColor(m, cv2.COLOR_BGR2RGB)).save(f"{WEB}/maps.webp", quality=94, method=5); cv2.imwrite(f"{HERE}/build/maps.png", m)
    R = lambda v, d=3: [round(float(i), d) for i in v]; scene = dict(horizon=W["summer"].hor, height=W["summer"].H, middle=R(C), shades=[R(np.array([p.small[p.cls == Q.SHADE]]).reshape(-1, 3).mean(0)[::-1], 1) for p in W.values()], hills=R(hills, 1), trees=R(trees, 1), belts=dict(hill=RH, tree=RT, T=48, MA=MA, MT=MT), atlas=tame(json.load(open(f"{HERE}/build/atlas.json")), cv2.cvtColor(np.asarray(Image.open(f"{WEB}/strokes.webp").convert("RGBA")), cv2.COLOR_RGBA2BGRA)), up=R(UP),
      canvases=[dict(name=n, x=q["site"]["x"], z=q["site"]["z"], yaw=q["site"]["yaw"], eye=p.eye, F=p.F, hor=p.hor, H=p.H, sun=[q["site"]["yaw"]+np.radians(SUN[n][0]), np.radians(SUN[n][1])], stacks=[R((q[k]["wx"], q[k]["wz"], q[k]["R"], q[k]["top"])) for k in "AB"]) for n, p in W.items() for q in [p.q]])
    json.dump(scene, open(f"{WEB}/scene.json", "w"), separators=(",", ":"), default=lambda v: round(float(v), 5)); total = 0
    for f in sorted(os.listdir(WEB)): n = os.path.getsize(f"{WEB}/{f}")/1e6; total += n; print(f"{n:6.2f} MB  {f}")
    print(f"{total:6.2f} MB in all")
