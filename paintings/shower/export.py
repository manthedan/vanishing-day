"""Writes what is served in web/worlds/shower from build/ (run crop, rain, lines, vangogh and build first)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../tools"))
import paint, cv2, json, numpy as np
from PIL import Image
import parts
from build import poly
D = os.path.dirname(os.path.abspath(__file__)); B = f"{D}/build/"; WEB = os.path.abspath(f"{D}/../../web/worlds/shower")+"/"; S = 2; W, H = 3200, 4934; f32 = np.float32
rd = lambda n, f=1: cv2.imread(B+n, f)
def small(im, w): h = round(im.shape[0]*w/im.shape[1]); return cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
def jpg(n, im, q): cv2.imwrite(WEB+n, im, [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_OPTIMIZE, 1])
def webp(n, im, q): Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA if im.shape[2] == 4 else cv2.COLOR_BGR2RGB)).save(WEB+n, quality=q, method=6, exact=True)
def tile(field, n, ov=96):                                       # a square of texture whose edges meet: blend the overlap across
    a = field[:n+ov, :n+ov].astype(f32); t = np.linspace(0, 1, ov, dtype=f32); u, v = np.sqrt(t), np.sqrt(1-t); a[:, :ov] = a[:, :ov]*u+a[:, n:n+ov]*v; a[:ov] = a[:ov]*u[:, None]+a[n:n+ov]*v[:, None]; return a[:n, :n]
def cutout(img, m, soft=1.2):
    ys, xs = np.where(m); p = 10; y0, y1, x0, x1 = ys.min()-p, ys.max()+p, xs.min()-p, xs.max()+p; q = m[y0:y1, x0:x1].astype(np.uint8); rgb = img[y0:y1, x0:x1]; core = cv2.erode(q, np.ones((3, 3))); _, lb = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    a, b = np.where(core > 0); lut = np.zeros((lb.max()+1, 3), np.uint8); lut[lb[a, b]] = rgb[a, b]; return np.dstack([np.where(core[..., None] > 0, rgb, lut[lb]), (cv2.GaussianBlur(q.astype(f32), (0, 0), soft)*255).astype(np.uint8)]), [x0/S, y0/S, x1/S, y1/S]
def puppet(name, q):                                             # each leg: where it is hung, how far down its foot is, and the angle at which it was drawn
    legs = []
    for l, (px, py) in zip(q["legs"], q["pivots"]): y1 = max(y for _, y in l); fx = np.mean([x for x, y in l if y > y1-9]); a = float(np.arctan2(fx-px, y1-py)); legs.append(dict(p=[px, py], a=round(a, 3), r=round(float(np.hypot(fx-px, y1-py)), 1), who=int(name in ("two", "women") and px > {"two": 958, "women": 388}[name])))
    return dict(foot=q["foot"], way=q["way"], legs=legs)
PAPER = np.array([[126, 150, 225], [150, 172, 232], [194, 207, 195], [205, 215, 205], [180, 228, 240], [200, 235, 245], [215, 205, 175], [120, 130, 200]], np.uint8)             # what lies behind the people: the railing's pink, water, deck (BGR)
def neat(pic, vans, limb, few):
    """A person, cut out cleanly: whatever still belongs to the bridge or the water outside the contour goes, and so do the crumbs left where rain was taken out."""
    rgb, al = pic[..., :3].copy(), pic[..., 3]; m = al > 127; lab = lambda q: cv2.cvtColor(q, cv2.COLOR_BGR2LAB).astype(f32)
    for k in ((7, 9, 7) if vans else () if limb and few else (5, 7, 5)): med = cv2.medianBlur(rgb, k); far = np.abs(lab(rgb)-lab(med)).max(2) > (7 if vans else 16); rgb[far] = med[far]
    if vans: rgb = cv2.addWeighted(cv2.bilateralFilter(rgb, 9, 34, 5), .7, rgb, .3, 0); m = cv2.erode(m.astype(np.uint8), np.ones((3, 3)), iterations=1 if limb else 2) > 0
    else:
        d = np.sqrt(((lab(cv2.GaussianBlur(rgb, (0, 0), .8))[:, :, None]-lab(PAPER[None])[0][None, None])**2).sum(3))/np.float32([40, 34, 34, 34, 22, 22, 34, 34]); d = (d[..., [0, 1, 2, 3, 6, 7]] if few else d).min(2); loose = (d < 1) & (rgb.max(2) > 112); out = ~m
        for _ in range(0 if limb and few else 4 if limb or few else 13): out |= (cv2.dilate(out.astype(np.uint8), np.ones((3, 3))) > 0) & loose
        m = ~out if limb and few else cv2.morphologyEx((~out).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
    n, lb, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); m = np.isin(lb, [j for j in range(1, n) if st[j, 4] > .04*m.sum()]); core = cv2.erode(m.astype(np.uint8), np.ones((3, 3))); _, l2 = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); a, b = np.where(core > 0); lut = np.zeros((l2.max()+1, 3), np.uint8); lut[l2[a, b]] = rgb[a, b]
    return np.dstack([np.where(core[..., None] > 0, rgb, lut[l2]), (cv2.GaussianBlur(m.astype(f32), (0, 0), 1.2)*255).astype(np.uint8)])
def tidy(atlas):
    """Put the strokes of the bridge in groups by their own colour (the labels are a little loose there), and take odd ones out of the water and the far shore."""
    S, R = atlas["strokes"], atlas["ranges"]; take = lambda n: S[R[n][0]:R[n][0]+R[n][1]]; g = {n: take(n) for n in R}; wood = g["deck"]+g["rail"]+g["timber"]
    g["deck"] = [t for t in wood if t[6] > 80 and t[4] > 125]; g["rail"] = [t for t in wood if t[6] < 50 and t[4] > 100]; g["timber"] = [t for t in wood if t not in g["deck"] and t not in g["rail"]]
    g["deck"] += [t for t in g["pale"] if t[4] > t[6]+15]; g["pale"] = [t for t in g["pale"] if t[4] <= t[6]+15]; g["far"] = [t for t in g["far"] if t[6] > t[4]+12]
    S[:] = [t for n in g for t in g[n]]; at = 0
    for n in g: R[n] = [at, len(g[n])]; at += len(g[n])
    print("tidy", R)
def smooth(img, atlas):                                          # the weave of the canvas and the varnish glare are out of scale once a stroke is a metre long: keep each stroke's tones, and turn its roughness into hairs along it
    for x, y, w, h, *_ in atlas["strokes"]:
        c = img[y:y+h, x:x+w]; rgb = c[..., :3].astype(f32); on = c[..., 3] > 90; med = cv2.medianBlur(c[..., :3].copy(), 11).astype(f32); med = cv2.GaussianBlur(med, (0, 0), 2); hair = cv2.GaussianBlur(rgb-med, (0, 0), sigmaX=9, sigmaY=.7); mean = med[on].mean(0) if on.any() else med.mean((0, 1)); lum = (med-mean).mean(2, keepdims=True); img[y:y+h, x:x+w, :3] = np.clip(mean+(med-mean)-lum+np.clip(lum, -13, 13)+np.clip(hair*1.4, -12, 12), 0, 255).astype(np.uint8)
if __name__ == "__main__":
    os.makedirs(WEB, exist_ok=True); whole, clean, vg, ink, label = rd("whole.png"), rd("clean.png"), rd("vg.png"), rd("ink.png", 0), rd("label.png", 0); tones = json.load(open(B+"tones.json"))
    jpg("painting.jpg", small(whole, 1700), 87); jpg("flat.jpg", small(whole, 830), 85); jpg("clean.jpg", small(clean, 2048), 86); i = 255-small(ink, 1600); webp("ink.webp", np.dstack([i]*3), 80)
    # ---------- the cut-outs, his and Van Gogh's, on one sheet ----------
    pics = {n: (rd(f"cut_{n}.png", -1), box) for n, box in tones["cuts"].items()}; hole = np.zeros((H, W), bool)
    for n, q in parts.V_FOLK.items():
        m = poly(q["body"], grow=2); pics["v_"+n] = cutout(vg, m); hole |= m
        for j, l in enumerate(q["legs"]): m = poly(l, grow=1); pics[f"v_{n}{j}"] = cutout(vg, m); hole |= m
    m = poly(*parts.V_SAILOR, grow=1); pics["v_sailor"] = cutout(vg, m); hole |= m; near = poly(*parts.V_RAFT, grow=5); q = cv2.GaussianBlur(vg, (0, 0), 2).astype(int); m = near & ((q[..., 2]-q[..., 0] > 26) | poly(*parts.V_RAFT, grow=-4)); m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))) > 0; pics["v_raft"] = cutout(vg, m); hole |= m
    for n, (q, box) in pics.items():
        if n.split("_")[-1] not in ("red", "yellow", "sign", "raft"): pics[n] = (neat(q, n.startswith("v_"), n[-1].isdigit(), n == "sailor" or n.startswith("women") and n[-1].isdigit()), box)
    order = sorted(pics, key=lambda k: -pics[k][0].shape[0]); SW = 2048; x = y = row = 0; pos = {}
    for k in order:
        h, w = pics[k][0].shape[:2]
        if x+w+4 > SW: x, y, row = 0, y+row, 0
        pos[k] = (x+2, y+2); x += w+4; row = max(row, h+4)
    SH = -(-(y+row)//4)*4; sheet = np.zeros((SH, SW, 4), np.uint8); sprites = {}
    for k in order: (px, py), (h, w) = pos[k], pics[k][0].shape[:2]; sheet[py:py+h, px:px+w] = pics[k][0]; sprites[k] = [round(v, 2) for v in pics[k][1]]+[round(v, 5) for v in (px/SW, py/SH, (px+w)/SW, (py+h)/SH)]
    webp("sprites.webp", sheet, 88); cv2.imwrite(f"{D}/look/sheet.png", small((sheet[..., :3]*(sheet[..., 3:]/255.)+np.array([90, 160, 90])*(1-sheet[..., 3:]/255.)).astype(np.uint8), 1400))
    # ---------- his copy ----------
    hv = cv2.resize(hole.astype(np.uint8), (1600, 2467), interpolation=cv2.INTER_NEAREST); hv = cv2.dilate(hv, np.ones((5, 5))); ys, xs = np.mgrid[0:2467, 0:1600]; filled = label.copy(); holes = label == 0
    _, lb = cv2.distanceTransformWithLabels(holes.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); lut = np.zeros(lb.max()+1, np.uint8); lut[lb[~holes]] = label[~holes]; filled = np.where(holes, lut[lb], label); v = np.where(hv > 0, 0, filled); vs = small(vg, 1600).astype(f32); vr = lambda k, a, b: [[float(vs[y0:y0+12][v[y0:y0+12] == k][:, c].mean())/255 if (v[y0:y0+12] == k).sum() > 60 else None for c in (2, 1, 0)] for y0 in np.linspace(a, b-13, 48).astype(int)]
    def ramp(rows): ok = [i for i, r in enumerate(rows) if r[0] is not None]; t = np.linspace(0, len(rows)-1, 1600); q = np.stack([np.interp(t, ok, [rows[i][c] for i in ok]) for c in (2, 1, 0)], 1); q = cv2.GaussianBlur(q.astype(f32)[None], (0, 0), 12, borderType=cv2.BORDER_REPLICATE); return np.repeat(np.clip(q*255+.5, 0, 255).astype(np.uint8), 2, 0)
    ramps = np.vstack([ramp(q) for q in (tones["sky"], tones["water"], tones["far"], vr(1, 0, 860), vr(3, 850, 2467), vr(2, 640, 1080))]); m = np.dstack([np.zeros_like(label), (v*32).astype(np.uint8), (label*32).astype(np.uint8)]); cv2.imwrite(WEB+"label.png", np.vstack([m, ramps]), [cv2.IMWRITE_PNG_COMPRESSION, 9])     # below the map: colours of sky (rows 0..860), water (850..2467), far shore (590..1080), then the same for his copy, two pixels each
    vc = cv2.inpaint(small(vg, 800), cv2.resize(cv2.dilate(hole.astype(np.uint8), np.ones((9, 9))), (800, 1234), interpolation=cv2.INTER_NEAREST), 4, cv2.INPAINT_TELEA); hs = cv2.GaussianBlur(cv2.dilate(hole.astype(np.uint8), np.ones((9, 9))).astype(f32), (0, 0), 2)[..., None]; vh = (vg*(1-hs)+cv2.resize(vc, (W, H))*hs).astype(np.uint8); jpg("vg.jpg", small(vh, 1800), 80)
    scan = cv2.imread(f"{D}/source/vangogh.jpg"); fr = scan[8:5276, 6:3836].copy(); X0, X1, Y0, Y1 = 616-6, 3176-6, 492-8, 4840-8; al = np.full(fr.shape[:2], 255, np.uint8); al[Y0:Y1, X0:X1] = 0; fr[Y0+60:Y1-60, X0+60:X1-60] = (40, 40, 60); webp("border.webp", small(np.dstack([fr, al]), 1000), 80); border = [round(v, 5) for v in (X0/fr.shape[1], Y0/fr.shape[0], X1/fr.shape[1], Y1/fr.shape[0])]; print("border opening", border, fr.shape)
    # ---------- grain: R the block's wood in the sky, G paper and speckle in the water, B the plain paper of the deck ----------
    g = cv2.cvtColor(clean, 6).astype(f32); hp = lambda a, s: a-cv2.GaussianBlur(a, (0, 0), s); lum = lambda a, s: hp(a, s)/np.maximum(cv2.GaussianBlur(a, (0, 0), s), 12)
    a = tile(lum(g, 40)[560:, 420:], 512); b = tile(lum(g, 40)[1960:, 700:], 512); even = lambda q: q-.85*(q.mean(1)[:, None]-q.mean())-.85*(q.mean(0)[None]-q.mean()); a, b = even(a), even(b); c = tile(lum(g, 16)[1960:, 2300:], 512); out = np.dstack([np.clip(128+q/q.std()*30, 0, 255) for q in (c, b, a)]).astype(np.uint8); print("grain", [round(float(q.std()), 4) for q in (a, b, c)]); webp("grain.webp", out, 82)
    # ---------- Van Gogh's strokes ----------
    p = paint.Painting("shower", B+"vg.png", hor=640, hw=.645); p.cls = v.astype(np.uint8); q = p.candidates(n=70000, min_len=20, max_len=150, max_wid=20, aspect=(2.4, 14)); k, L, aa, bb, ang = q["kind"], q["L"], q["a"], q["b"], q["ang"]; up = np.abs(ang-90) < 45; flat = ~up; y = q["y"]
    groups = {"sky": ((k == 1) & up & (L > 42) & (y > 90), 84), "skydark": ((k == 1) & (L < 34), 20), "far": ((k == 2), 44), "green": ((k == 3) & flat & (aa < -5) & (L > 32) & (y < 1900), 70), "pale": ((k == 3) & flat & (aa >= -6) & (L > 45) & (y < 1500), 30), "navy": ((k == 3) & (y > 1900) & (L < 40), 40), "deck": ((k == 6), 46), "rail": ((k == 5), 34), "timber": ((k == 4), 60)}
    print({n: int(m.sum()) for n, (m, _) in groups.items()}); p.library(groups, calm=("sky",)); smooth(p.atlas_img, p.atlas); Image.fromarray(cv2.cvtColor(p.atlas_img, cv2.COLOR_BGRA2RGBA)).save(WEB+"strokes.webp", quality=78, method=6, exact=True)
    tidy(p.atlas); lines = [r for r in json.load(open(B+"lines.json")) if r[3]-r[1] > 60 and r[5] > .1]; print("rain lines", len(lines))
    json.dump(dict(horizon=640, height=2467, hw=.645, eye=1.6, atlas=p.atlas, cuts=sprites, border=border, folk={n: dict(his=puppet(n, a), vans=puppet(n, b)) for (n, a), b in zip(parts.FOLK.items(), parts.V_FOLK.values())}, sky=tones["sky"], water=tones["water"], far=tones["far"], trees=tones["trees"], shore=[[a, b] for a, b in parts.SHORE], rain=[[round(v, 1) if j < 5 else round(v, 2) for j, v in enumerate(r)] for r in lines]), open(WEB+"scene.json", "w"), separators=(",", ":")); paint.write_strokes(WEB+"canvas.bin", [])
    tot = 0
    for f in sorted(os.listdir(WEB)): n = os.path.getsize(WEB+f)/1e6; tot += n; print(f"{n:6.2f} MB  {f}")
    print(f"{tot:6.2f} MB in all")
