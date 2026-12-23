from scipy import ndimage
"""The Church at Auvers, cut into a place. colour.py first (once), then this. land.py: terrain, church, village. labels.py: what is what in the picture."""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, "..", "..", "tools"), HERE]
from paint import *
from numba import njit
import land; from labels import *; from land import height, ss
p = Painting("church", f"{HERE}/build/church.png", crop=(.004, .004, .996, .996), hor=land.HOR, hw=1.42, eye=land.EYE)
label(p); mask = lambda *k: np.isin(p.cls, k)
CHURCH = (STEP, CHOIR, ROOF, GABLE, TOWER, FRONT, ORANGE, CHAPEL, NORTH); GROUND = (PATH, LIGHT, DARK, FLOWERS)

# ---------- the woman: lifted off, so she can walk ----------
wm = np.zeros((p.H, p.W), np.uint8); cv2.fillPoly(wm, [np.array(WOMAN, np.int32)], 1); p.lift(wm > 0, push=3); p.heal(wm > 0, tries=400)
# and seen from in front: the same figure, but there is a face in the bonnet and an apron over the skirt (his canvas and brushmarks kept, only the colour turned)
fr = p.sprites[0]["img"].copy(); H_, W_ = fr.shape[:2]; u_, v_ = np.meshgrid(np.arange(W_)/W_, np.arange(H_)/H_); rag = cv2.GaussianBlur(np.random.default_rng(4).normal(size=(H_, W_)).astype(np.float32), (0, 0), 5); rag /= rag.std()
def wash(cx, cy, rx, ry, bgr, k=.9): m = ss(1.12, .92, ((u_-cx)/rx)**2+((v_-cy)/ry)**2+.10*rag)[..., None]*k; lum = lab_of(fr[..., :3])[..., :1]/100; fr[..., :3] = np.clip(fr[..., :3]*(1-m)+m*np.array(bgr)*(.55+.55*lum), 0, 255).astype(np.uint8)
wash(.47, .118, .115, .058, (112, 146, 192), .75); wash(.47, .082, .10, .014, (52, 62, 88), .6); wash(.50, .56, .17, .17, (214, 196, 178), .55); p.sprites.append(dict(img=fr, box=p.sprites[0]["box"])); p.save("front.png", np.hstack([p.sprites[0]["img"][..., :3], fr[..., :3]]))

# ---------- depth ----------
@njit(cache=True)
def fill(zb, tri, z):                                           # nearest surface at every pixel
    H, W = zb.shape
    for k in range(len(tri)):
        a, b, c = tri[k]; x0, x1 = max(0, int(min(a[0], b[0], c[0]))), min(W-1, int(max(a[0], b[0], c[0]))+1); y0, y1 = max(0, int(min(a[1], b[1], c[1]))), min(H-1, int(max(a[1], b[1], c[1]))+1); d = (b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d) < 1e-6: continue
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                u = ((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d; v = ((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d
                if u < -.02 or v < -.02 or u+v > 1.02: continue
                q = 1/(1/z[k, 0]*(1-u-v)+1/z[k, 1]*u+1/z[k, 2]*v)
                if q < zb[y, x]: zb[y, x] = q
def surface(faces):
    zb = np.full((p.H, p.W), 1e4, np.float32)
    for f in faces: P = f["P"]; q = land.seen(P); z = P[..., 2]; i = lambda a: [a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]]; Q, Z = [t.reshape(-1, *t.shape[2:]) for t in i(q)], [t.reshape(-1) for t in i(z)]; fill(zb, np.concatenate([np.stack([Q[0], Q[1], Q[2]], 1), np.stack([Q[0], Q[2], Q[3]], 1)]), np.concatenate([np.stack([Z[0], Z[1], Z[2]], 1), np.stack([Z[0], Z[2], Z[3]], 1)]))
    return zb
def carry(a, ok):                                               # nearest good value for the rest
    _, lb = cv2.distanceTransformWithLabels((~ok).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(ok); r = np.zeros(lb.max()+1, np.float32); r[lb[ys, xs]] = a[ys, xs]; return r[lb]
own = land.FACES[:land.CHURCH[0]]; Z = np.zeros((p.H, p.W), np.float32); yy, xx = np.mgrid[0:p.H, 0:p.W]
for k in CHURCH: m = p.cls == k; b = surface([f for f in own if f["kind"] == k]); ok = (b < 1e3) & m; Z[m] = carry(b, ok)[m]; print(f"kind {k}: {ok.sum()/m.sum():.0%} of it on the model, {Z[m].min():.1f} to {Z[m].max():.1f} m")
g = np.isin(p.cls, GROUND); sub = np.zeros_like(g); sub[::3, ::3] = True; t = g & sub; z = np.zeros_like(Z); z[t] = p.march(xx[t].astype(float), yy[t].astype(float), height, near=3.4, far=130.); far = t & (z > 125); print("ground that never meets the land:", far.sum(), "of", t.sum(), [int(v) for v in (xx[far].min(), xx[far].max(), yy[far].min(), yy[far].max())] if far.any() else ""); Z[g] = carry(z, t & ~far)[g]
Z[mask(DARK)] = np.minimum(Z[mask(DARK)], 23.5); hedge = (p.cls == LIGHT) & (xx > 1540) & (yy < 1365); Z[hedge] = 50.
Z[mask(SKY)] = 600.; Z[mask(TREE) & (xx < 124)] = 48.; Z[mask(TREE) & (xx >= 124)] = 57.; Z[mask(HOUSE) & (xx < 800)] = 51.; Z[mask(HOUSE) & (xx > 800)] = 53.4; Z[mask(WALL)] = 34.
st = p.find_strokes(size=1.2, seed=3); si, sj = np.clip(st[:, 1].astype(int), 0, p.H-1), np.clip(st[:, 0].astype(int), 0, p.W-1); kind = st[:, 5].astype(int); ink = cv2.dilate((p.cls != SKY).astype(np.uint8), np.ones((9, 9), np.uint8)); edge_ = np.zeros(len(st), bool)      # sky strokes that carry a bit of the church's outline: they go as soon as you step aside (kind 2)
for u in (-.5, -.25, 0, .25, .5):
    for v in (-.5, 0, .5): c_, s_ = np.cos(st[:, 2]), np.sin(st[:, 2]); a_, b_ = u*st[:, 3], v*st[:, 4]; edge_ |= ink[np.clip(st[:, 1]+a_*s_+b_*c_, 0, p.H-1).astype(int), np.clip(st[:, 0]+a_*c_-b_*s_, 0, p.W-1).astype(int)] > 0
at_ = Z[si, sj]; near_ = ndimage.distance_transform_edt(p.cls == SKY, return_distances=False, return_indices=True); at_[(kind == SKY) & edge_] = Z[near_[0], near_[1]][si, sj][(kind == SKY) & edge_]*1.01      # the bits of outline hang at the depth of what they outline
far_ = cv2.distanceTransform((p.cls == SKY).astype(np.uint8), cv2.DIST_L2, 5); far_[1250:] = 0; edge_ |= far_[si, sj] - .4*st[:, 3] < 14+70*np.random.default_rng(8).random(len(st))**1.4      # and more of them, raggedly, or the church would leave its outline in the sky
kind[(kind == SKY) & edge_] = 2; print("sky strokes that touch something:", (kind == 2).sum(), "of", (kind < 3).sum()); p.canvas(at_, kind); np.save(f"{p.build}/Z.npy", Z)
c = p.candidates(min_len=34)
if "stats" in sys.argv:
    for k in np.unique(c["kind"]): q = c["kind"] == k; print(int(k), q.sum(), *[np.percentile(c[n][q], [10, 50, 90]).round().astype(int) for n in ("L", "a", "b", "len", "wid")])
    sys.exit()

# ---------- the library ----------
K, L, a, b, ln, wd = c["kind"], c["L"], c["a"], c["b"], c["len"], c["wid"]; on = lambda *k: np.isin(K, k); wall_ = on(STEP, CHOIR, FRONT, CHAPEL, NORTH, TOWER, GABLE); green = on(LIGHT, DARK, FLOWERS); big = ln > 24
lib = {
    "sky_light": (on(SKY) & (L > 44) & big, 20), "sky_mid": (on(SKY) & (L > 33) & (L <= 44) & big, 32), "sky_dark": (on(SKY) & (L <= 33) & (b < -18) & big, 36),
    "line": ((L < 20) & (b < 12) & ~on(SKY) & (ln/wd > 3.4), 28), "edge": (on(*CHURCH) & (L > 66) & (a > -4) & (b > 2) & (b < 34), 16),
    "tree_dark": (on(TREE, DARK, FLOWERS) & (L < 34) & (a < -3) & (b > 3), 22), "tree_light": (on(TREE, DARK, FLOWERS, LIGHT) & (L > 40) & (L < 66) & (a < -8) & (b > 24) & (b < 52), 20),
    "lawn": (on(LIGHT) & (L > 60) & (a < -8) & (b > 38) & (b < 57), 26), "lawn_olive": (green & (L > 40) & (L <= 62) & (b > 24) & (a < 0) & (b < 56), 22), "mound": (on(DARK) & (L <= 36) & (b > 2), 24), "mound_blue": (on(DARK, PATH) & (b < -14) & (L > 20) & (L < 62), 22),
    "path_cream": (on(PATH) & (L > 70) & (b > 14), 28), "path_white": (on(PATH) & (L > 66) & (b <= 14) & (b > -14), 22), "path_brown": (on(PATH) & (L > 30) & (L < 60) & (a > 14) & (b > 18), 28), "path_olive": (on(PATH) & (L > 44) & (L < 70) & (a < 13) & (b > 22), 22),
}
p.library(lib, cell=(512, 72)); first = p.atlas_img, p.atlas
# short dabs: the flowers in the grass
c2 = p.candidates(min_len=16, max_len=90, max_wid=26, aspect=(1.4, 5), coherence=.2, n=120000, seed=2); K, L, a, b = c2["kind"], c2["L"], c2["a"], c2["b"]; on = lambda *k: np.isin(K, k); green = on(LIGHT, DARK, FLOWERS)
p.library({"fleck_white": (green & (L > 72) & (b < 32), 24), "fleck_yellow": (green & (L > 66) & (b > 50) & (a > -8), 20), "fleck_teal": (green & (L > 28) & (L < 58) & (b < 4) & (a < 0), 14)}, cell=(256, 72), cols=16, apart=9); second = p.atlas_img, p.atlas
# standing wheat: strokes already cut for the field he painted up that lane a few weeks later (web/worlds/field)
from PIL import Image
fa = json.load(open(f"{ROOT}/web/worlds/field/scene.json"))["atlas"]; fi = cv2.cvtColor(np.array(Image.open(f"{ROOT}/web/worlds/field/strokes.webp").convert("RGBA")), cv2.COLOR_RGBA2BGRA); third = np.zeros((480, 4096, 4), np.uint8), dict(ranges={}, strokes=[])
for name, parts in {"wheat_gold": (("wheat_up", 24), ("wheat_broad", 10)), "wheat_brown": (("wheat_red", 10),), "wheat_dark": (("wheat_dark", 4),)}.items():
    third[1]["ranges"][name] = [len(third[1]["strokes"]), sum(n for _, n in parts)]
    for i in (fa["ranges"][q][0]+j for q, n in parts for j in range(n)): r_, c_ = divmod(len(third[1]["strokes"]), 8); x, y = fa["strokes"][i][:2]; third[0][r_*80:r_*80+80, c_*512:c_*512+512] = fi[y:y+80, x:x+512]; third[1]["strokes"].append([c_*512, r_*80, *fa["strokes"][i][2:]])
sheets = [first, second, third]; at = {"size": [4096, sum(i.shape[0] for i, _ in sheets)], "ranges": {}, "strokes": []}; y = 0
for img, A in sheets: at["ranges"].update({n: [r[0]+len(at["strokes"]), r[1]] for n, r in A["ranges"].items()}); at["strokes"] += [[s[0], s[1]+y, *s[2:]] for s in A["strokes"]]; y += img.shape[0]
p.atlas_img, p.atlas = np.vstack([i for i, _ in sheets]), at; al = p.atlas_img[..., 3:]/255.; p.save("library.png", cv2.resize((128*(1-al)+p.atlas_img[..., :3]*al).astype(np.uint8), None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA)); print("library", len(at["strokes"]), "strokes", at["size"])
if "library" in sys.argv: sys.exit()

# ---------- the sky ----------
sk = p.small[mask(SKY)]; sl = lab_of(sk.reshape(-1, 1, 3))[:, 0, 0]; pal = np.array([sk[np.argsort(sl)][int(i/256*len(sk)):int((i+1)/256*len(sk))].mean(0) for i in range(256)]); pal = cv2.GaussianBlur(pal, (1, 21), 0)
# great slow whorls, as in the two upper corners of the picture: centre (azimuth, elevation in degrees), reach, which way round
WHORL = [(-24, 34, 17, 1), (21, 36, 15, -1), (-62, 30, 22, -1), (58, 24, 20, 1), (100, 40, 26, -1), (-104, 28, 22, 1), (142, 24, 20, 1), (-148, 36, 26, -1), (178, 18, 15, -1), (-20, 68, 24, -1), (110, 70, 24, 1), (-130, 68, 22, 1)]
def swirl(AZ, EL):
    D = np.stack([np.cos(EL)*np.sin(AZ), np.sin(EL), np.cos(EL)*np.cos(AZ)], -1); D = D+.10*np.stack([p.noise3(D, 2.2, i) for i in range(3)], -1); D /= np.linalg.norm(D, axis=-1, keepdims=True); psi = .16*p.noise3(D, 1.6, 5)+.35*D[..., 1]; ring = 0*AZ
    for az, el, r, s in WHORL: az, el, r = np.radians([az, el, r]); d = np.arccos(np.clip(D@np.array([np.cos(el)*np.sin(az), np.sin(el), np.cos(el)*np.cos(az)]), -1, 1)); f = np.exp(-(d/r)**2); psi += .34*f; ring += f*np.sin(d/r*7.5-.5)
    return psi, ring
AZ, EL = p.sky_dirs(); psi, ring = swirl(AZ, EL); gy, gx = np.gradient(gaussian_filter(np.hstack([psi]*3), 2.)); W_ = AZ.shape[1]; gx, gy = gx[:, W_:2*W_]/np.maximum(np.cos(EL), .2), gy[:, W_:2*W_]; turn = np.arctan2(-gy, gx)+np.pi/2
def colour(AZ, EL): e = np.degrees(EL); r = np.interp(e, [-6, 2, 10, 22, 40, 62, 90], [.86, .84, .74, .55, .36, .24, .16])+.17*ring+.09*p.noise3(np.stack([np.cos(EL)*np.sin(AZ), np.sin(EL), np.cos(EL)*np.cos(AZ)], -1), 9., 3)+.06*np.sin(psi*38); return pal[(np.clip(r, 0, 1)*255).astype(int)]
p.sky(colour=colour, angle=lambda AZ, EL: turn, hold=26., blur=6)
clear = cv2.erode(mask(SKY).astype(np.uint8), np.ones((13, 13), np.uint8)).astype(np.float32); full = sum(cv2.GaussianBlur(p.small.astype(np.float32)*clear[..., None], (0, 0), q)*w for q, w in ((14, 1.), (50, .02), (160, .0004)))/sum(cv2.GaussianBlur(clear, (0, 0), q)*w for q, w in ((14, 1.), (50, .02), (160, .0004)))[..., None]; full = np.nan_to_num(full, nan=120.)      # the sky with nothing standing in it
sky_ = cv2.imread(f"{p.web}/sky.png"); D_ = np.cos(EL)*np.cos(AZ); u, v = 800+np.cos(EL)*np.sin(AZ)/np.maximum(D_, .01)*p.F, p.hor-np.sin(EL)/np.maximum(D_, .01)*p.F; q = cv2.remap(full.astype(np.float32), u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); t = ((D_ > .2) & (u > 0) & (u < p.W) & (v > 0) & (v < p.hor+120)).astype(np.float32); sky_[:256] = sky_[:256]*(1-t[..., None])+q*t[..., None]
# round his canvas the strokes run as his do, but only where his sky reaches its edge; where a tree or a roof does, the whorls simply run on, or the sky would break off along a line there
_, lb = cv2.distanceTransformWithLabels((t == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(t > 0); his = np.zeros(lb.max()+1, np.float32); his[lb[ys, xs]] = cv2.remap(clear, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[ys, xs]; m = gaussian_filter(his[lb], 4)[..., None]
way = np.dstack([0*turn, np.sin(2*turn), np.cos(2*turn)])*(1-m)+(sky_[256:]/127.5-1)*m; way /= np.hypot(way[..., 1:2], way[..., 2:3])+1e-6; sky_[256:] = np.dstack([sky_[256:, :, 0], enc(way[..., 1], -1, 1), enc(way[..., 2], -1, 1)]); cv2.imwrite(f"{p.web}/sky.png", sky_)

# ---------- the ground plan ----------
g = Map(-72, -58, 172); h = height(g.X, g.Z); near = np.maximum(g.Z, .1); u, v = p.px(g.X, h, near); view = (g.Z > p.ZC) & (u > 0) & (u < p.W-1) & (v > 0) & (v < p.H-1); iu, iv = np.clip(u, 0, p.W-1).astype(int), np.clip(v, 0, p.H-1).astype(int)
cl = np.where(view, p.cls[iv, iu], 0); seen = np.isin(cl, GROUND) & (Z[iv, iu] > near*.93) & (Z[iv, iu] < near*1.07)
WAYS = dict(road=([(.8, 7), (.8, 3), (.3, -3), (-1.2, -12), (-1.6, -22), (.2, -33), (-1.5, -45), (-7, -57)], 1.95), left=([(.4, 5.5), (-1.6, 8), (-3.6, 10.8), (-5.6, 14.2), (-7.3, 17.6), (-9.3, 21.5), (-10.2, 27), (-8.8, 33), (-5.4, 39.5), (-.5, 45.5), (5.5, 51), (12, 54)], 1.15),
    right=([(1.4, 6.5), (2.6, 9), (4.4, 12), (5.9, 14.5), (8, 17.7), (10.3, 21.8), (13.6, 27), (17.4, 32.5), (20, 38), (20.8, 44), (19, 49.5), (15.5, 53)], 1.15), limb=([(-7.3, 17.6), (-10, 18.8), (-16, 19.5), (-26, 21), (-38, 20), (-52, 16)], .95), lane=([(13.6, 53.4), (15, 60), (16.5, 68), (19.5, 77), (21.7, 84), (22, 90), (22, 99), (22, 106.6)], 1.3), join=([(5.5, 51), (12, 54), (15.5, 53)], 1.6), door=([(14.15, 47.5), (13.7, 50.4), (13.6, 53.6)], .8))
sd, tx, tz, each = np.full(h.shape, 1e9), 0*h, 0*h+1, {}
for n, (q, half) in WAYS.items(): d, x, z_ = g.line(q, half); each[n] = d; m = d < sd; sd[m], tx[m], tz[m] = d[m], x[m], z_[m]
yard = g.shape([(11.2, 90.4), (33.2, 90.4), (33., 110), (11., 110)]); path = np.where(seen, cl == PATH, sd < 0) & (~yard | (sd < 0)); path = cv2.GaussianBlur(path.astype(np.float32), (0, 0), 1.6) > .5; way = g.distance(path); th = np.arctan2(tx, tz); c2_, s2_ = [cv2.GaussianBlur(q.astype(np.float32), (0, 0), 3) for q in (np.cos(2*th), np.sin(2*th))]; r = np.hypot(c2_, s2_)+1e-6
church = g.shape(*land.PLAN); body = g.shape(*land.PLAN, *land.SOLID); TREES = [(-21.6, 48., 3.6, 8.4), (-21.8, 63., 2.9, 9.6), (-30.5, 51., 3.4, 8.), (-39., 38., 3.8, 9.), (-27., 27.5, 2.2, 5.), (-37., 58., 3.6, 8.6), (37.5, 58., 3.6, 9.), (42., 38., 3.8, 8.6), (24.5, 19., 2.3, 5.4), (-17.5, -4., 3.2, 7.6), (-19., -34., 3.6, 8.6), (16.5, -16., 3.2, 7.8), (18., -46., 3.8, 9.), (-5.8, -52., 3., 7.6), (21., 2., 3., 7.), (30.4, 106.6, 1.5, 5.6)]
for x, z_, *_ in TREES: body |= np.hypot(g.X-x, g.Z-z_) < .3
for x in (20.9, 22.2): body |= (np.abs(g.X-x) < .35) & (np.abs(g.Z-109.) < .3)
stop = g.distance(body); no = lambda f, k: p.noise3(np.stack([g.X*f, 0*g.X, g.Z*f], -1), 1., k); n1, n2 = no(.11, 1), no(.05, 2)
near_church = g.distance(church); dark = np.where(seen, cl == DARK, near_church < 3.6+1.6*n1).astype(np.float32); flowers = np.where(seen, cl == FLOWERS, (n2 > .14) & (near_church > 3)).astype(np.float32); plot = np.floor((g.X*.94+g.Z*.34+3*n1)/27), np.floor((g.Z*.94-g.X*.34+2*n2)/38); crop = ((plot[0]*7+plot[1]*13) % 5); outer = np.maximum.reduce([(g.X-41-3*n1)/3, (-g.X-43-3*n1)/3, (-g.Z-50-3*n1)/3])
flowers = np.maximum(flowers, (outer > .5) & (crop == 3) & (g.Z < 40) & (way > .5)).astype(np.float32); wheat = np.maximum(ss(0, 1, (g.Z-61-3*n1)/3), ss(0, 1, outer)*(crop != 3)*((crop != 1) | (g.Z > 30)))*ss(.5, 1.1, way)*(g.distance(yard) > .5)*(g.distance(body) > .5)
iv2 = np.clip(p.px(g.X, h+1.3, near)[1], 0, p.H-1).astype(int); cover = lambda i: Z[i, iu] < near*.94; under = view & cover(iv) & cover(iv2)      # ground that something in the picture hides, grass and all
soft = lambda q, s=1.5: cv2.GaussianBlur(np.asarray(q, np.float32), (0, 0), s)
g.write(p, [(way+2)/8, c2_/r*.5+.5, s2_/r*.5+.5], [soft(dark), soft(flowers), soft(wheat)], [(stop+1)/4, soft(under, 1), soft(yard, 1)])
pic = np.zeros((*h.shape, 3), np.uint8); pic[:] = (90, 200, 170); pic[dark > .5] = (40, 60, 50); pic[flowers > .5] = (60, 170, 90); pic[wheat > .5] = (60, 190, 230); pic[way < 0] = (190, 220, 235); pic[yard & (way > 0)] = (160, 190, 200); pic[body] = (60, 60, 200); pic[seen] = pic[seen]*.75; pic[under & ~body] = (pic[under & ~body]*.9).astype(np.uint8); p.save("plan.png", pic[::-1])

# the sand's short dashes, laid like bricks in rows across the way: place, direction, brown or olive
from scipy.interpolate import splprep, splev
look = lambda a, x, z: g.look(a, np.asarray(x), np.asarray(z)); rg, bricks = np.random.default_rng(8), []; owner = np.argmin(np.stack(list(each.values())), 0); way_ = cv2.GaussianBlur(way.astype(np.float32), (0, 0), 1.)
for i_, (n, (q, half)) in enumerate(WAYS.items()):
    tck = splprep(np.array(q, float).T, s=0, k=min(3, len(q)-1))[0]; e = np.linspace(0, 1, 4000); c_ = np.array(splev(e, tck)).T; d_ = np.gradient(c_, axis=0); l_ = np.r_[0, np.cumsum(np.hypot(*np.diff(c_, axis=0).T))]; d_ /= np.linalg.norm(d_, axis=1, keepdims=True); S = np.arange(0, l_[-1], .46); T = np.arange(-6, 6, .155)
    for k_, s_ in enumerate(S):
        o = [np.interp(s_, l_, c_[:, a]) for a in (0, 1)]; w = [np.interp(s_, l_, d_[:, a]) for a in (0, 1)]; w2 = [np.interp(s_+.5, l_, d_[:, a]) for a in (0, 1)]; bend_ = (w[0]*w2[1]-w[1]*w2[0])/.5; t = T+.0775*(k_ % 2)+rg.normal(0, .014, len(T)); s2 = rg.normal(0, .035, len(T))+.05*np.sin(t*2.1+k_*.3); x, z_ = o[0]+w[1]*t+w[0]*s2, o[1]-w[0]*t+w[1]*s2
        room = 1+bend_*t; near_ = look(way_, x, z_); ok = (near_ < -.09) & (look(owner == i_, x, z_) > .5) & (room > .25) & (rg.random(len(T)) < np.clip(room*1.1, 0, 1)*.93); tone_ = look(n1, x, z_)*.5+.3*look(n2, x, z_)+rg.normal(0, .16, len(T)); a_ = np.arctan2(w[0], w[1])+rg.normal(0, .09, len(T))
        bricks += [(x[i]*200, z_[i]*200, a_[i]*5000, int(near_[i] > -.42 or tone_[i] > .02)) for i in np.where(ok)[0]]
np.round(np.array(bricks)).astype("<i2").tofile(f"{p.web}/bricks.bin"); print("bricks", len(bricks))

# ---------- the church and the village: grids of points, each with its place in the painting ----------
data, faces = [], []; okay = {k: cv2.erode((p.cls == k).astype(np.uint8), np.ones((5, 5), np.uint8)) for k in CHURCH}; nearest = {}
for k, m in okay.items(): _, lb = cv2.distanceTransformWithLabels(1-m, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); y_, x_ = np.where(m); lx, ly = np.zeros(lb.max()+1, np.float32), np.zeros(lb.max()+1, np.float32); lx[lb[y_, x_]], ly[lb[y_, x_]] = x_, y_; nearest[k] = lx[lb], ly[lb]
for i, f in enumerate(land.FACES):
    U = f["U"].copy(); own_ = i < land.CHURCH[0] and f["kind"] in CHURCH and np.abs(U[-1]-land.seen(f["P"][-1])).max() < .01 and np.abs(U[f["sk"]]-land.seen(f["P"][f["sk"]])).max() < .01
    if own_: a_, b_ = np.clip(U[..., 1].astype(int), 0, p.H-1), np.clip(U[..., 0].astype(int), 0, p.W-1); X_, Y_ = nearest[f["kind"]]; inside = okay[f["kind"]][a_, b_] > 0; U = np.where(inside[..., None], U, np.stack([X_[a_, b_], Y_[a_, b_]], -1))
    m, n = f["P"].shape[:2]; faces.append([m, n, int(own_), f["kind"], round(float(f["shade"]), 2), int(i >= land.CHURCH[0]), *([] if f["patch"] is None else [int(f["fine"]), *[int(v_) for v_ in f["patch"].ravel()]])]); data.append(np.concatenate([f["P"]*200, U*10], -1).reshape(-1, 5))
np.round(np.concatenate(data)).clip(-32767, 32767).astype("<i2").tofile(f"{p.web}/walls.bin")
sil = cv2.dilate(mask(*CHURCH).astype(np.uint8)*255, np.ones((3, 3), np.uint8)); behind = cv2.dilate((~mask(SKY)).astype(np.uint8)*255, np.ones((261, 261), np.uint8)); behind[1330:] = 255; cv2.imwrite(f"{p.web}/church.png", cv2.resize(np.dstack([0*sil, behind, sil]), (800, p.H//2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 9])
loop = [(-2., 7.8), (-3.6, 10.6), (-5.6, 14.2), (-7.4, 17.8), (-9.3, 21.5), (-10.2, 27), (-8.8, 33), (-5.4, 39.5), (-.5, 45.5), (5.5, 51), (12, 53.8), (17, 52.), (19.8, 48.5), (20.8, 44), (20, 38), (17.4, 32.5), (13.6, 27), (10.3, 21.8), (8, 17.7), (6., 14.5), (4.2, 11.6), (2., 8.4), (.2, 6.9), (-1.2, 7.)]
q = np.array(splev(np.linspace(0, 1, 400), splprep(np.array(loop+loop[:1]).T, s=0, per=1)[0])).T
p.export(quality=80, atlas_quality=82, scene=dict(faces=faces, lines=[[l["style"], round(l["w"], 2), int(i >= land.CHURCH[1]), *[int(round(v_*100)) for v_ in np.asarray(l["P"]).ravel()]] for i, l in enumerate(land.LINES)], trees=TREES, door=[[round(float(v_), 2) for v_ in land.loc(.05, 19.66, land.GW_)], [round(float(v_), 4) for v_ in (-land.R[0], 0, -land.R[1])]], rose=[[round(float(v_), 2) for v_ in land.loc(.05, 19.6, 12.1)], [round(float(v_), 4) for v_ in (-land.R[0], 0, -land.R[1])]], walk=[[round(float(x), 2), round(float(z_), 2)] for x, z_ in q[:-1]]))
