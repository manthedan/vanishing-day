"""Step 4. Writes everything the world needs into web/worlds/winter/."""
from trees import *
from PIL import Image
p, d = prepare(); t = grown(p, d); land = d["land"]; X, Z, H, S = heights(); T, own, lit = colours(p, land, X, Z, H, S); L8 = lambda im: cv2.cvtColor(im, cv2.COLOR_BGR2RGB)
# The canvas without its trees and stars, stroke by stroke. Each stroke goes to its own mountain, or out on the ice, or into the sky.
q = copy.copy(p); q.big = land.copy(); q.refresh(); q.cls = p.cls.copy(); st = q.find_strokes(layers=((36, 280, 66, 70, 20), (23, 200, 36, 50, 11)), size=1.15, thin_top=1.); k = st[:, 5].astype(int); z = np.full(len(st), 800.)
m = k == SNOW; z[m] = z_at(st[m, 1])
for n in LINES: m = k == n; z[m] = depth(st[m, 0], st[m, 1], n)
m = k == SKY; edge = cv2.distanceTransform((p.cls == SKY).astype(np.uint8), cv2.DIST_L2, 5); z[m] = 800+np.minimum(edge[np.clip(st[m, 1], 0, p.H-1).astype(int), np.clip(st[m, 0], 0, p.W-1).astype(int)], 90)      # a sky stroke knows how near the mountains it lies
g = cv2.GaussianBlur(d["gone"].astype(np.float32), (0, 0), 6)[np.clip(st[:, 1], 0, p.H-1).astype(int), np.clip(st[:, 0], 0, p.W-1).astype(int)]; k = np.where((k > 1.5) & (g > .3), np.where(k == SNOW, 5, 6), k)      # strokes that only fill the place of a tree: 5 on the ice, 6 on the hills
p.canvas(z, k, st)
# Strokes lifted out of the picture, to paint the rest of the world with.
p.patched[:] = cv2.dilate(d["gone"], np.ones((7, 7), np.uint8)); c = p.candidates(n=120000, min_len=30, max_len=190, max_wid=20, aspect=(2.6, 14), coherence=.28, thr=9.); hill, ice, sky = c["kind"] >= 20, c["kind"] == SNOW, c["kind"] == SKY; pc = lambda m, a: np.percentile(c["L"][m], a)
print({n: (int(m.sum()), [round(float(pc(m, a))) for a in (5, 50, 95)]) for n, m in (("hill", hill), ("ice", ice), ("sky", sky))})
p.library({"hatch_light": (hill & (c["L"] > pc(hill, 66)), 90), "hatch_mid": (hill & (c["L"] <= pc(hill, 70)) & (c["L"] > pc(hill, 25)), 70), "hatch_dark": (hill & (c["L"] <= pc(hill, 28)), 40), "snow_blue": (ice & (c["L"] > pc(ice, 45)), 60), "snow_teal": (ice & (c["L"] <= pc(ice, 50)), 50), "sky": (sky, 80)}, cell=(384, 64), cols=10, apart=16)
a, n = p.atlas["ranges"]["sky"]
for x, y, w, h_, *_ in p.atlas["strokes"][a:a+n]:                       # no cracks or glints in the sky's strokes
    c_ = p.atlas_img[y:y+h_, x:x+w]; m = c_[..., 3] > 128; md = np.median(c_[m][:, :3], axis=0); c_[..., :3] = np.clip(c_[..., :3], md-9, md+9).astype(np.uint8)
# The sky, all the way round: a deep blue along the mountains that sinks into the dark of the night overhead.
st0 = np.array([(33.6, (3, 53, 94)), (26, (4, 62, 104)), (18, (4, 69, 116)), (8, (4, 72, 144)), (-6, (4, 74, 156))][::-1], dtype=object); els = [float(a) for a, _ in st0]+[60, 90]; cols = [np.array(b, float) for _, b in st0]+[np.array((2, 43, 78.)), np.array((1, 34, 62.))]
def night(az, el): e = np.degrees(el)+7*q.noise3(np.stack([np.cos(el)*np.sin(az), np.sin(el), np.cos(el)*np.cos(az)], -1), 2.2, 5); g = 1+.10*q.noise3(np.stack([np.cos(el)*np.sin(az), np.sin(el), np.cos(el)*np.cos(az)], -1), 5., 7); return np.stack([np.interp(e, els, [v[i] for v in cols])*g for i in (2, 1, 0)], -1)
q.sky(colour=night, angle=lambda az, el: 0*az, hold=60, blur=9); s = cv2.imread(f"{p.web}/sky.png"); AZ, EL = q.sky_dirs(); a = .07*np.sin(3*AZ+5*EL)+smooth(.7, 1.3, EL)*2.2*q.noise3(np.stack([np.cos(EL)*np.sin(AZ), np.sin(EL), np.cos(EL)*np.cos(AZ)], -1), 1.6, 9); s[q.PH:, :, 1], s[q.PH:, :, 2] = enc(np.sin(2*a), -1, 1), enc(np.cos(2*a), -1, 1); cv2.imwrite(f"{p.web}/sky.png", s)
# Stars: what the painter added to his blue. One strip of small pictures; laid on as light they give back exactly his stars.
f = p.big.shape[1]/1600; C = 72; strip = np.zeros((C, C*8, 3), np.uint8); stars = []
for i, (x, y, r) in enumerate(d["stars"]):
    R = r+3; M = np.float32([[2*R*f/C, 0, (x-R)*f], [0, 2*R*f/C, (y-R)*f]]); a, b = [cv2.warpAffine(im.astype(np.float32), M, (C, C), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP) for im in (p.big, cv2.GaussianBlur(land, (0, 0), 4))]; g = np.hypot(*(np.mgrid[:C, :C]-(C-1)/2.))/(C/2); strip[:, i*C:(i+1)*C] = (np.clip(a-b-2, 0, 255)*smooth(1., .72, g)[..., None]).astype(np.uint8); stars.append([round(float(v), 1) for v in (x, y, R)])
cv2.imwrite(f"{p.web}/stars.png", strip)
# The lie of the land (height in two bytes, and where the painter's own paint may lie on it), its colour, and the picture without trees; in its fourth channel, the trees.
healed = cv2.remap(cv2.GaussianBlur(d["gone"].astype(np.float32), (0, 0), 5), np.clip(800+X/np.maximum(Z, 1)*F, 0, p.W-1).astype(np.float32), np.clip(HOR-(H-EYE)/np.maximum(Z, 1)*F, 0, p.H-1).astype(np.float32), cv2.INTER_LINEAR); own = own*(1-.72*smooth(.25, .8, healed))      # where he painted a tree, not the snow behind it, new strokes may lie
h = np.round((H+8)*200).astype(int).clip(0, 65535); Image.fromarray(np.dstack([h >> 8, h & 255, (own*255).astype(int)]).astype(np.uint8)).save(f"{p.web}/height.png", optimize=True); Image.fromarray(L8(T.astype(np.uint8))).save(f"{p.web}/ground.webp", quality=90, method=6)
LW = 2400; LH = round(LW*p.H/1600); im = cv2.resize(land, (LW, LH), interpolation=cv2.INTER_AREA); im = np.minimum(im, np.minimum(cv2.medianBlur(im, 7), 250)+5); a = cv2.resize(d["m"], (LW, LH), interpolation=cv2.INTER_AREA); Image.fromarray(np.dstack([L8(im), np.round(a*15).astype(np.uint8)*17])).save(f"{p.web}/land.webp", quality=88, method=5, exact=True)
# Trees: lines of [x, y, depth, thickness], dabs of needles, and small dabs for whatever the lines left uncovered, so that from the front nothing of the painted trees is missing.
K = 2; cov = np.zeros(d["m"].shape, np.uint8); xy = lambda a, b: (int(round(a*K)), int(round(b*K)))
for l in t["lines"]:
    for i in range(len(l["x"])-1): cv2.line(cov, xy(l["x"][i], l["y"][i]), xy(l["x"][i+1], l["y"][i+1]), 1, max(1, int(min(l["r"][i], l["r"][i+1])*1.2*2*K)))
puffs = [[*v[:4]] for v in sorted(t["puffs"], key=lambda v: -v[4])]; firm = sum(v[4] > .5 for v in t["puffs"]); [cv2.circle(cov, xy(v[0], v[1]), int(v[3]*.7*K), 1, -1) for v in puffs]; left = (d["m"] > .3) & (cov == 0); rng = np.random.default_rng(2); n0 = len(puffs)
for a, b in rng.permutation(np.argwhere(left)):
    if left[a, b]: r = 4.4; puffs.append([b/K, a/K, float(t["zmap"][a, b]), r]); left[max(0, a-int(r*.62*K)):a+int(r*.62*K)+1, max(0, b-int(r*.62*K)):b+int(r*.62*K)+1] = False
print("dabs", n0, "+ fillers", len(puffs)-n0)
lines = [[round(float(l["rank"]), 2), l["trunk"] or 0, l["free"], [int(round(v*10)) for v in l["r2"]], [int(round(v)) for i in range(len(l["x"])) for v in (l["x"][i]*10, l["y"][i]*10, l["z"][i]*1000, l["r"][i]*10)]] for l in t["lines"]]
p.export(quality=86, atlas_quality=86, scene=dict(stars=stars, trees=dict(lines=lines, dabs=[[int(v[0]*10), int(v[1]*10), int(v[2]*1000), int(v[3]*10)] for v in puffs], first=int(firm)), map=dict(x0=X0, z0=Z0, n=N)))
