"""Step 4: turn the flat analysis into a place.

World: metres, x right, y up, z into the picture. The painter's eye E is at (0, 1.6, 0) and the canvas hangs at z = 3.2.
Writes everything the page loads into web/.
"""
import cv2, os, json, numpy as np
from scipy.interpolate import splprep, splev
from scipy.ndimage import map_coordinates, gaussian_filter
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B, WEB = f"{root}/build", f"{root}/web"; os.makedirs(WEB, exist_ok=True)
EYE, ZC, CW = 1.6, 3.2, 4.8                       # eye height, canvas distance, canvas width
F = 1600*ZC/CW; HOR = 318.0                       # focal length and horizon row, in 1600-wide pixels
cls = cv2.imread(f"{B}/cls.png", 0); clean = cv2.imread(f"{B}/clean1600.png"); H, W = cls.shape

def terrain(x, z):
    r = np.hypot(x, z); far = np.clip((r-26)/70, 0, 1); far = far*far*(3-2*far)
    return 3.0*far + .55*np.clip((r-14)/30, 0, 1)*np.sin(x*.09+1.3)*np.sin(z*.07+.4)

# ---------- ground map ----------
N = 1024; EXT = 128.0; X0, Z0 = -64.0, -44.0      # metres covered by the map and its corner
gx, gz = np.meshgrid(X0+(np.arange(N)+.5)*EXT/N, Z0+(np.arange(N)+.5)*EXT/N)
PATHS = {  # centre lines: the first stretch follows the painting, the rest is invented
 "middle": ([(0,3.0),(-.67,4.47),(-.32,5.65),(.33,7.05),(1.23,9.38),(1.52,12.5),(1.25,16.7),(1.25,22.2),(.4,28),(-3,35),(-8,41),(-10,49),(-6,57),(1,62),(4,69)], 1.05),
 "left":   ([(-.4,3.2),(-1.4,3.7),(-2.47,4.47),(-3.5,5.65),(-4.66,7.05),(-6.37,9.38),(-8.9,12.5),(-13,16),(-19,19),(-27,20),(-35,25),(-38,34),(-33,43),(-22,48),(-10,49)], .52),
 "right":  ([(0,2.6),(1.5,3.3),(3.3,4.6),(5.9,6.4),(10,9.2),(16,12.5),(23,15),(30,20),(34,28),(32,38),(24,46),(14,52),(5,57),(1,62)], 1.0),
 "behind": ([(0,4.2),(0,1.5),(-.3,-3),(-1.5,-10),(-1,-18),(3,-27),(10,-36),(14,-50)], 1.15)}
best = np.full((N, N), 1e9); tx = np.zeros((N, N)); tz = np.ones((N, N)); lat = np.zeros((N, N)); strip = np.full((N, N), 1e9); out = {}
for name, (pts, hw) in PATHS.items():
    p = np.array(pts, float); tck, _ = splprep(p.T, s=0, k=3); n = 900
    q = np.array(splev(np.linspace(0, 1, n), tck)).T; d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)
    out[name] = [[round(float(a), 2), round(float(b), 2)] for a, b in q[::18]]
    for i in range(n):
        R = 9.; i0, i1 = [int(np.clip((q[i, 0]+s*R-X0)/EXT*N, 0, N)) for s in (-1, 1)]; j0, j1 = [int(np.clip((q[i, 1]+s*R-Z0)/EXT*N, 0, N)) for s in (-1, 1)]
        if i1 <= i0 or j1 <= j0: continue
        s = np.s_[j0:j1, i0:i1]; ex, ez = gx[s]-q[i, 0], gz[s]-q[i, 1]; dd = np.hypot(ex, ez)-hw; m = dd < best[s]
        best[s] = np.where(m, dd, best[s]); tx[s] = np.where(m, d[i, 0], tx[s]); tz[s] = np.where(m, d[i, 1], tz[s])
        lat[s] = np.where(m, (ex*d[i, 1]-ez*d[i, 0])/hw, lat[s])
# Inside the frame, trust the painting: project each patch of ground onto the canvas and read what is there.
with np.errstate(all="ignore"):
    px = 800+gx/gz*F; py = HOR+EYE/gz*F
inside = (gz > 3.95) & (gz < 25) & (px > 0) & (px < W-1) & (py < H-1)
pc = np.zeros((N, N), np.uint8); pc[inside] = cls[py[inside].astype(int), px[inside].astype(int)]
is_path = np.where(inside, pc == 3, (best < 0) | ((np.hypot(gx, gz-1.2) < 2.75) & (gz < 3.95)));   # with a trodden patch where the painter stood
bush = np.where(inside, pc == 5, False); grass = np.where(inside, pc == 4, False)
# carry the bank of bushes and the grass verge on along the left path
ld = np.abs(best); along = (gx < -8) & (gx > -30) & (gz > 10) & (gz < 26) & ~inside
bush |= along & (best > 0) & (best < 1.5) & (lat < 0)
def sm(m, s): return gaussian_filter(m.astype(np.float32), s)
is_path = sm(is_path, 1.6) > .5
sd = (cv2.distanceTransform((~is_path).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform(is_path.astype(np.uint8), cv2.DIST_L2, 5))*EXT/N
tl = np.hypot(tx, tz); c2 = (tz*tz-tx*tx)/tl**2; s2 = 2*tx*tz/tl**2      # double angle, so opposite directions agree
c2, s2 = gaussian_filter(c2, 3), gaussian_filter(s2, 3)
# grass between and beside the wheel ruts; the painting decides inside the frame
lab = cv2.cvtColor(cv2.GaussianBlur(clean, (0, 0), 5).astype(np.float32)/255, cv2.COLOR_BGR2LAB)
green = np.clip(1.25-np.abs(lat)/.24, 0, 1) + np.clip((np.abs(lat)-.80)/.15, 0, 1)
gp = np.zeros((N, N)); gp[inside] = np.clip((2-lab[..., 1][py[inside].astype(int), px[inside].astype(int)])/8, 0, 1)
green = np.where(inside, gp, np.clip(green, 0, 1)*(best < .35))
enc = lambda v, lo, hi: np.clip((v-lo)/(hi-lo)*255, 0, 255).astype(np.uint8)
top = np.dstack([enc(sd, -4, 4), enc(c2, -1, 1), enc(s2, -1, 1)])
bot = np.dstack([enc(sm(green*(sd < .5), 1.2), 0, 1), enc(sm(bush, 2.0), 0, 1), enc(sm(grass, 2.0), 0, 1)])
cv2.imwrite(f"{WEB}/ground.png", np.vstack([top, bot])[..., ::-1])
cv2.imwrite(f"{B}/dbg_ground.png", cv2.flip(np.hstack([top, bot])[..., ::-1], 0))

# ---------- how far away each stroke is ----------
def lookup(a, x, z):
    return map_coordinates(a.astype(np.float32), [(z-Z0)/EXT*N-.5, (x-X0)/EXT*N-.5], order=1, mode="nearest")
sbush, sgrass = sm(bush, 2.0), sm(grass, 2.0)
def surface(x, z):
    d = lookup(sd, x, z); crop = np.clip(d/.55, 0, 1)*.95; b = lookup(sbush, x, z); g = lookup(sgrass, x, z)
    return terrain(x, z) + crop*(1-g)*(1-b)+b*np.clip(d/.4, 0, 1)*.6+g*.1
def depth(cx, cy, k):
    dx, dy = (cx-800)/F, (HOR-cy)/F; z = np.full(len(cx), 200.0); live = k != 1
    ground = np.where(dy < -1e-4, EYE/np.maximum(-dy, 1e-4), 1e9)
    flat = live & ((k == 3) | (k == 4)); z[flat] = np.minimum(ground[flat], 27)
    crop = live & ~flat; zz = 3.4; hit = np.zeros(len(cx), bool)
    while zz < 105:
        y = EYE+dy*zz; s = surface(dx*zz, np.full(len(cx), zz)); new = crop & ~hit & (y <= s); z[new] = zz; hit |= new; zz *= 1.006
    z[crop & ~hit] = 100
    return z
st = np.load(f"{B}/canvas_strokes.npy"); rng = np.random.default_rng(5)
st = st[(st[:, 6] < 2) | (rng.random(len(st)) < .72)]
z = depth(st[:, 0], st[:, 1], st[:, 5].astype(int))
print("depth by class", {k: [round(float(q), 1) for q in np.percentile(z[st[:, 5] == k], [0, 25, 50, 75, 100])] for k in (2, 3, 4, 5)})
rows = [[int(a[0]*10), int(a[1]*10), int((a[2] % np.pi)*1000), int(a[3]*10), int(a[4]*10), int(d*100), int(a[5]), int(a[6])] for a, d in zip(st, z)]
open(f"{WEB}/canvas.json", "w").write("[\n"+",\n".join(json.dumps(r, separators=(",", ":")) for r in rows)+"\n]")
print("canvas strokes", len(rows))
dm = np.zeros((H, W), np.float32)
for a, d in zip(st[st[:, 6] == 1], z[st[:, 6] == 1]): cv2.circle(dm, (int(a[0]), int(a[1])), 9, float(np.log(d)), -1)
cv2.imwrite(f"{B}/dbg_depth.png", cv2.applyColorMap(np.clip((dm-1.2)/(4.7-1.2)*255, 0, 255).astype(np.uint8), cv2.COLORMAP_TURBO))

# ---------- the rest of the sky ----------
PW, PH = 1024, 256; EL0, EL1 = -6.0, 90.0
az = ((np.arange(PW)+.5)/PW*360-180); el = EL1-(np.arange(PH)+.5)/PH*(EL1-EL0); AZ, EL = np.meshgrid(np.radians(az), np.radians(el))
D = np.stack([np.cos(EL)*np.sin(AZ), np.sin(EL), np.cos(EL)*np.cos(AZ)], -1)
g3 = np.random.default_rng(11).normal(size=(3, 48, 48, 48)).astype(np.float32)
def noise(p, f, k): return map_coordinates(gaussian_filter(g3[k], .8, mode="wrap")*2.2, [(p[..., i]*f*(1.0 if i != 1 else 1.35)+17.3*(i+1)) for i in range(3)], order=3, mode="grid-wrap")
warp = np.stack([noise(D, 1.7, i) for i in range(3)], -1); P = D+.34*warp
field = .62*noise(P, 2.6, 0)+.42*noise(P, 6.0, 1)+.26*noise(P, 13, 2); field /= field.std()
sky = cls == 1; fill = clean.copy(); low = np.array([np.where(sky[:, x])[0].max() for x in range(W)])
for x in range(W): fill[low[x]-9:, x] = np.median(fill[max(low[x]-34, 0):low[x]-10, max(x-14, 0):x+15].reshape(-1, 3), axis=0)
blurred = cv2.GaussianBlur(fill, (0, 0), 7); sl = cv2.cvtColor(blurred.astype(np.float32)/255, cv2.COLOR_BGR2LAB)[..., 0]
srt = np.sort(sl[sky][::7]); order = np.argsort(sl[sky]); pal = blurred[sky][order]; ns = len(pal)
def vivid(q):                                     # the more saturated half, so averaging doesn't turn blue to grey
    sat = q.max(1).astype(int)-q.min(1); return q[sat >= np.median(sat)].mean(0)
pal = np.array([vivid(pal[int(i*(ns-ns//100)/255):int(i*(ns-ns//100)/255)+ns//100]) for i in range(256)]); pal = cv2.GaussianBlur(pal, (1, 9), 0)   # his sky colours, dark to light
rank = np.searchsorted(srt, sl)/len(srt)
with np.errstate(all="ignore"):
    u = 800+D[..., 0]/D[..., 2]*F; v = HOR-D[..., 1]/D[..., 2]*F
infr = (D[..., 2] > .2) & (u >= 0) & (u < W-1) & (v >= 0) & (v < 420); ui = np.clip(np.nan_to_num(u), 0, W-1).astype(np.float32); vi = np.clip(np.nan_to_num(v), 0, 330).astype(np.float32)
prank = cv2.remap(rank.astype(np.float32), ui, vi, cv2.INTER_LINEAR)
eld = np.degrees(EL); base = np.interp(eld, [-6, 4, 12, 30, 60, 90], [.80, .74, .50, .36, .25, .17])
syn = base + field*np.interp(eld, [-6, 5, 25, 90], [.13, .25, .29, .25])
dist, lb = cv2.distanceTransformWithLabels((~infr).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
ys, xs = np.where(infr); res = np.zeros(lb.max()+1, np.float32); rs = gaussian_filter(np.where(infr, prank-syn, 0), 9)/np.maximum(gaussian_filter(infr.astype(np.float32), 9), .05)
res[lb[ys, xs]] = rs[ys, xs]; near = res[lb]*np.exp(-(dist/42.)**1.5)
R = np.clip(np.where(infr, prank, syn+gaussian_filter(near, 5)), 0, 1)
colr = pal[(R*255).astype(int)]
colr[infr] = np.stack([cv2.remap(blurred[..., c].astype(np.float32), ui, vi, cv2.INTER_LINEAR) for c in range(3)], -1)[infr]
# strokes run along the bands of light and dark, as they do round his clouds
f2 = np.hstack([field]*3); f2 = gaussian_filter(f2+.55*np.radians(np.hstack([eld]*3))*-.6, 5); gy, gxn = np.gradient(f2); gxn /= np.maximum(np.cos(np.hstack([EL]*3)), .25)
th = np.arctan2(-gy, gxn)[:, PW:2*PW] + np.pi/2                       # angle in (azimuth, elevation), anticlockwise from level
gray = cv2.cvtColor(clean, cv2.COLOR_BGR2GRAY).astype(np.float32); a_, b_ = cv2.Scharr(gray, cv2.CV_32F, 1, 0), cv2.Scharr(gray, cv2.CV_32F, 0, 1)
A, Dd, O = [cv2.GaussianBlur(q, (0, 0), 12) for q in (a_*a_, b_*b_, a_*b_)]; pth = -(.5*np.arctan2(2*O, A-Dd)+np.pi/2)
wt = np.where(infr, 1, np.exp(-dist/20.)); pc2 = cv2.remap(np.cos(2*pth).astype(np.float32), ui, vi, cv2.INTER_LINEAR); ps2 = cv2.remap(np.sin(2*pth).astype(np.float32), ui, vi, cv2.INTER_LINEAR)
r1, r2 = np.zeros(lb.max()+1, np.float32), np.zeros(lb.max()+1, np.float32); r1[lb[ys, xs]] = pc2[ys, xs]; r2[lb[ys, xs]] = ps2[ys, xs]
c2 = np.cos(2*th)*(1-wt)+r1[lb]*wt; s2 = np.sin(2*th)*(1-wt)+r2[lb]*wt; m = np.hypot(c2, s2)+1e-6
ori = np.dstack([np.full((PH, PW), 0, np.uint8), enc(s2/m, -1, 1), enc(c2/m, -1, 1)])
cv2.imwrite(f"{WEB}/sky.png", np.vstack([np.clip(colr, 0, 255).astype(np.uint8), ori]))

# ---------- pictures ----------
cv2.imwrite(f"{WEB}/painting.jpg", cv2.imread(f"{B}/clean4096.png"), [cv2.IMWRITE_JPEG_QUALITY, 90])
from PIL import Image
at = cv2.cvtColor(cv2.imread(f"{B}/atlas.png", -1), cv2.COLOR_BGRA2RGBA); Image.fromarray(at).save(f"{WEB}/strokes.webp", quality=88, method=6, exact=True)
cr = cv2.cvtColor(cv2.imread(f"{B}/crows.png", -1), cv2.COLOR_BGRA2RGBA); Image.fromarray(cr).save(f"{WEB}/crows.webp", quality=92, method=6, exact=True)
a = json.load(open(f"{B}/atlas.json")); crows = json.load(open(f"{B}/crows.json"))
for c in crows:                                       # last number: the nearest paint behind each crow, so none hides behind the wheat
    m = (np.abs(st[:, 0]-(c[0]+c[2])*800) < (c[2]-c[0])*800+22) & (np.abs(st[:, 1]-(c[1]+c[3])*H/2) < (c[3]-c[1])*H/2+16)
    c.append(float(z[m].min()))
json.dump({"horizon": HOR, "height": H, "atlas": a, "crows": [[round(v, 5) for v in c] for c in crows], "paths": out}, open(f"{WEB}/scene.json", "w"), separators=(",", ":"))
for f in sorted(os.listdir(WEB)): print(f"{os.path.getsize(f'{WEB}/{f}')/1e6:6.2f} MB  {f}")
