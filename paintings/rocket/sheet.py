"""Cutting things out of the scans by hand: thin 'sauce' sweeps for the engine's stroke library, and a second sheet (dabs.webp) of see-through pieces:
sparks, lamps, veils of smoke, people. Every pixel of colour is Whistler's; only the outlines of the sweeps and of the extra people are made here."""
from base import *

# ---------- sweeps: strips of his thin paint, with dry, streaky ends ----------
def bristle(h, w, rng, dry=.16, rough=.5):
    """Opacity of one sweep of a wide flat brush: every hair starts and stops at its own place, a few run dry early."""
    hair = lambda s: cv2.GaussianBlur(rng.normal(size=(h, 1)).astype(np.float32), (1, 0), s, sigmaY=s)[:, 0] if s else rng.normal(size=h)
    def edge():
        a = gaussian_filter(rng.normal(size=h), 1.1); a /= np.abs(a).max()+1e-6; b = gaussian_filter(rng.normal(size=h), h/7); b /= np.abs(b).max()+1e-6; return dry*(.35+.55*(a*rough+b*(1-rough)))+.02
    x = np.linspace(0, 1, w)[None]; s0, s1 = edge()[:, None], edge()[:, None]; grain = gaussian_filter(rng.normal(size=(h, w)), (.7, 9)); grain /= grain.std()
    a = np.minimum((x-s0)/.035, (1-s1-x)/.05)+.5+grain*.35*np.exp(-np.minimum(x-s0, 1-s1-x)/.06)
    y = np.linspace(0, 1, h)[:, None]; wob = gaussian_filter(rng.normal(size=w), w/14); wob /= np.abs(wob).max()+1e-6; wob2 = gaussian_filter(rng.normal(size=w), w/14); wob2 /= np.abs(wob2).max()+1e-6
    b = np.minimum((y-.05-.05*wob[None])/.05, (.95+.05*wob2[None]-y)/.05)+grain*.3; return np.clip(np.minimum(a, b), 0, 1).astype(np.float32)

def no_glints(im, r=9, over=2.5):
    """Varnish glints and dust off the strips that will be used again and again."""
    med = cv2.medianBlur(im, r); d = lab_of(im)[..., 0]-lab_of(med)[..., 0]; a = cv2.GaussianBlur(cv2.dilate((d > over).astype(np.float32), np.ones((3, 3))), (0, 0), 1)[..., None]; return (im*(1-a)+med*a).astype(np.uint8)
def sweeps(im, K, mask, n, L, W, ang, seed=0, tone=None, spread=8., busy=None, cell=(384, 64), tries=5000, apart=.6):
    """n strips, L x W pixels of a 1600-wide picture, laid at ang (radians, y down; a number or a map). tone: (low, high) lightness wanted. busy: keep strips whose inside varies less (or more, if negative) than this."""
    rng = np.random.default_rng(seed); ys, xs = np.where(mask); L2, W2 = L, W; lab = getattr(sweeps, "labs", None) or {}; key = id(im)
    if key not in lab: lab[key] = lab_of(cv2.resize(im, None, fx=1/K, fy=1/K, interpolation=cv2.INTER_AREA)); sweeps.labs = lab
    Ls = lab[key][..., 0]; H, WW = Ls.shape; out = []; got = []
    for _ in range(tries):
        if len(out) >= n: break
        i = rng.integers(len(ys)); y, x = ys[i], xs[i]; a = (ang if np.isscalar(ang) else float(ang[y, x]))+rng.normal(0, .05); ca, sa = np.cos(a), np.sin(a); l, w = L*rng.uniform(.8, 1.15), W*rng.uniform(.75, 1.2)
        t = np.linspace(-.5, .5, 9); u, v = np.meshgrid(t*l, t[::2]*w); px, py = x+ca*u-sa*v, y+sa*u+ca*v
        if px.min() < 3 or py.min() < 3 or px.max() > WW-4 or py.max() > H-4: continue
        iy, ix = py.astype(int), px.astype(int)
        if not mask[iy, ix].mean() > .93: continue
        q = Ls[iy, ix]; m = q.mean()
        if tone and not tone[0] <= m <= tone[1]: continue
        if busy is not None and ((q.std() > busy) if busy > 0 else (q.std() < -busy)): continue
        if any(np.hypot(x-c, y-d) < apart*L*.6 for c, d in got): continue
        CW, CH = cell; s = min(CW/(l*K), CH/(w*K), 1.35); dw, dh = int(l*K*s)//2*2, int(w*K*s)//2*2; M = np.array([[ca/s, -sa/s, x*K-(ca*dw-sa*dh)/2/s], [sa/s, ca/s, y*K-(sa*dw+ca*dh)/2/s]], np.float32)
        out.append((cv2.warpAffine(im, M, (dw, dh), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT), bristle(dh, dw, rng), l, w)); got.append((x, y))
    print(f"    {len(out)} of {n} strips"); assert out; return out

def pack_library(p, groups, cell=(384, 64), cols=8):
    """Same sheet and scene.json entry as paint.py's library()."""
    total = sum(len(v) for v in groups.values()); assert total <= 512, total; CW, CH = cell; rows = -(-total//cols); atlas = np.zeros((rows*CH, cols*CW, 4), np.uint8); info, ranges, at = [], {}, 0
    for name, strips in groups.items():
        ranges[name] = [at, len(strips)]
        for rgb, al, l, w in strips:
            r, c = divmod(at, cols); x0, y0 = c*CW, r*CH; dh, dw = al.shape; atlas[y0:y0+CH, x0:x0+CW, :3] = cv2.copyMakeBorder(rgb, 0, CH-dh, 0, CW-dw, cv2.BORDER_REPLICATE); atlas[y0:y0+dh, x0:x0+dw, 3] = enc(al); mean = rgb.reshape(-1, 3)[al.ravel() > .5].mean(0)[::-1]
            info.append([x0, y0, dw, dh, *[round(float(t), 1) for t in mean], round(l*2, 1), round(w*2, 1)]); at += 1
    p.atlas_img, p.atlas = atlas, dict(size=[cols*CW, rows*CH], ranges=ranges, strokes=info); al = atlas[..., 3:]/255.; p.save("library.png", cv2.resize((128*(1-al)+atlas[..., :3]*al).astype(np.uint8), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA)); print("library", {k: v[1] for k, v in ranges.items()}, total)

# ---------- the sheet of see-through pieces ----------
class Sheet:
    def __init__(s, width=2048): s.items, s.W = [], width
    def add(s, rgb, a, group, **info):
        """rgb: BGR piece, a: 0..1 opacity. The colour is carried out past the edge so that filtering never picks up a neighbour."""
        core = (a > .35).astype(np.uint8); core = core if core.any() else (a >= a.max()).astype(np.uint8); _, lb = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(core); lut = np.zeros((lb.max()+1, 3), np.float32); lut[lb[ys, xs]] = rgb[ys, xs]
        k = np.clip(a*3, 0, 1)[..., None]; s.items.append(dict(img=np.dstack([np.clip(rgb*k+lut[lb]*(1-k), 0, 255).astype(np.uint8), enc(a)]), group=group, **info)); return len(s.items)-1
    def write(s, p, name="dabs.webp", quality=80):
        from PIL import Image
        order = sorted(range(len(s.items)), key=lambda i: -s.items[i]["img"].shape[0]); x = y = row = 0; pos = {}; P = 3
        for i in order:
            h, w = s.items[i]["img"].shape[:2]
            if x+w+2*P > s.W: x, y, row = 0, y+row, 0
            pos[i] = (x+P, y+P); x += w+2*P; row = max(row, h+2*P)
        H = -(-(y+row)//4)*4; sheet = np.zeros((H, s.W, 4), np.uint8)
        for i, it in enumerate(s.items):
            (px, py), (h, w) = pos[i], it["img"].shape[:2]; b = cv2.copyMakeBorder(it["img"], P, P, P, P, cv2.BORDER_REPLICATE); b[:P, :, 3] = b[-P:, :, 3] = 0; b[:, :P, 3] = b[:, -P:, 3] = 0; sheet[py-P:py+h+P, px-P:px+w+P] = b; it["uv"] = [round(v, 6) for v in (px/s.W, py/H, (px+w)/s.W, (py+h)/H)]
        Image.fromarray(cv2.cvtColor(sheet, cv2.COLOR_BGRA2RGBA)).save(f"{p.web}/{name}", quality=quality, alpha_quality=60, method=6, exact=True); al = sheet[..., 3:]/255.; p.save("dabs.png", (np.array([60, 55, 45])*(1-al)+sheet[..., :3]*al).astype(np.uint8)); print("sheet", sheet.shape, len(s.items)); return {g: [{k: v for k, v in it.items() if k not in ("img", "group")} for it in s.items if it["group"] == g] for g in dict.fromkeys(it["group"] for it in s.items)}

def unmix(I, B, a, lo=.12):
    """The paint F that, laid over B with opacity a, gives I."""
    q = np.maximum(a, lo)[..., None]; return np.clip((I.astype(np.float32)-(1-q)*B)/q, 0, 255)
