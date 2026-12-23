"""Takes the dry print apart: heals the paper corners, lifts people, raft and title boxes off, says for every pixel what it shows, and measures the colours of sky and water.
Reads build/{base,dry,ink}.png, writes build/{whole,clean}.png, build/label.png, build/cut_*.png and build/tones.json. export.py then writes what is served."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../tools")); import queue_up
import cv2, json, numpy as np
from rain import FT, FB, NT, NB, X
import parts
D = os.path.dirname(os.path.abspath(__file__)); B = f"{D}/build/"; S = 2; W, H = 3200, 4934; f32 = np.float32
SKY, FAR, WATER, TIMBER, RAIL, DECK = 1, 2, 3, 4, 5, 6
def poly(*ps, grow=0):
    m = np.zeros((H, W), np.uint8); [cv2.fillPoly(m, [np.int32(np.round(np.array(p)*S*16))], 1, shift=4) for p in ps]
    if grow: k = cv2.getStructuringElement(2, (2*abs(grow)+1,)*2); m = cv2.dilate(m, k) if grow > 0 else cv2.erode(m, k)
    return m > 0
def low(img, ok, s):                                             # blur that only knows the good pixels
    w = cv2.GaussianBlur(ok.astype(f32), (0, 0), s)[..., None]; return cv2.GaussianBlur(img*ok[..., None].astype(f32), (0, 0), s)/np.maximum(w, 1e-4)
def borrow(im, hole, dx, dy, s=30, pad=160):                     # fill a hole with the print's own colour field from (dx, dy) further on, brought to the tone of the surroundings
    ys, xs = np.where(hole); y0, y1, x0, x1 = max(ys.min()-pad, 0), min(ys.max()+pad, H), max(xs.min()-pad, 0), min(xs.max()+pad, W)
    a = im[y0:y1, x0:x1].astype(f32); h = hole[y0:y1, x0:x1]; yy, xx = np.mgrid[y0:y1, x0:x1].astype(f32); b = cv2.remap(im, xx+dx, yy+dy, 1, borderMode=cv2.BORDER_REFLECT).astype(f32)
    ok = ~cv2.dilate(h.astype(np.uint8), np.ones((5, 5))).astype(bool); d = a-b; q = low(d, ok, s)
    for big in (70, 160, 400): w = cv2.GaussianBlur(ok.astype(f32), (0, 0), s)[..., None]; q = np.where(w > .02, q, low(d, ok, big)); s = big
    m = cv2.GaussianBlur(cv2.dilate(h.astype(np.uint8), np.ones((3, 3))).astype(f32), (0, 0), 1.5)[..., None]; im[y0:y1, x0:x1] = np.clip(a*(1-m)+(b+q)*m, 0, 255).astype(np.uint8)

def corners(im):                                                 # the block's corners were cut, so bare paper shows: carry the colour across
    for cx, cy, sx, sy in ((0, 0, 1, 1), (W-1, 0, -1, 1), (0, H-1, 1, -1), (W-1, H-1, -1, -1)):
        n = 110; box = im[(slice(0, n) if sy > 0 else slice(H-n, H)), (slice(0, n) if sx > 0 else slice(W-n, W))]; pale = (cv2.GaussianBlur(box, (0, 0), 1.5).min(2) > 70).astype(np.uint8)
        yy, xx = np.mgrid[0:n, 0:n]; u = xx if sx > 0 else n-1-xx; v = yy if sy > 0 else n-1-yy; m = cv2.dilate(pale*(u+v < 100), np.ones((13, 13))) > 0; m &= u+v < 108; print("corner", m.sum())
        out = box.copy()
        for y in range(n):
            row = np.where(m[y])[0]
            if not len(row): continue
            k = len(row); far = np.arange(n) if sx > 0 else np.arange(n)[::-1]; e = max(u[y][row])+1; src = [far[min(n-1, e+(i*7+y*3) % 40)] for i in range(k)]; out[y, row] = box[y, src]
        box[:] = np.where(m[..., None], cv2.GaussianBlur(out, (3, 1), 0), box)

if __name__ == "__main__":
    base, dry = cv2.imread(B+"base.png"), cv2.imread(B+"dry.png"); [corners(a) for a in (base, dry)]; cv2.imwrite(B+"whole.png", base)
    yy = np.arange(H)[:, None]/S+.25; xs = np.arange(W)/S+.25; c = lambda line: np.interp(xs, X, line)[None]; ft, fb, nt, nb = c(FT), c(FB), c(NT), c(NB); tree, shore = [np.interp(xs, *np.array(sorted(q), float).T)[None] for q in (parts.TREES, parts.SHORE)]
    # ---------- cut-outs ----------
    im = dry.astype(f32); hole = np.zeros((H, W), bool); meta = {}
    def cut(name, m, soft=.8, img=dry):                          # colour is carried outwards past the edge, so that no background shines through when it is drawn small
        ys, xs2 = np.where(m); p = 10; y0, y1, x0, x1 = max(ys.min()-p, 0), min(ys.max()+p, H), max(xs2.min()-p, 0), min(xs2.max()+p, W); q = m[y0:y1, x0:x1].astype(np.uint8); rgb = img[y0:y1, x0:x1].copy()
        core = cv2.erode(q, np.ones((3, 3))); core = core if core.any() else q; _, lb = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); a, b = np.where(core > 0); lut = np.zeros((lb.max()+1, 3), np.uint8); lut[lb[a, b]] = rgb[a, b]
        rgb = np.where(core[..., None] > 0, rgb, lut[lb]); al = cv2.GaussianBlur(q.astype(f32), (0, 0), soft)*255; cv2.imwrite(B+f"cut_{name}.png", np.dstack([rgb, al.astype(np.uint8)])); meta[name] = [x0/S, y0/S, x1/S, y1/S]
    lum = cv2.GaussianBlur(dry, (0, 0), .8).min(2).astype(int); lab = cv2.cvtColor(cv2.GaussianBlur(dry, (0, 0), 1.), cv2.COLOR_BGR2LAB).astype(int); deckish = (np.abs(lab-np.array([232, 124, 146])).sum(2) < 34); waterish = (np.abs(lab-np.array([205, 122, 128])).sum(2) < 60) & (lab[..., 0] > 150) & (lab[..., 2] < 134)
    for name, q in parts.FOLK.items():
        body, legs = q["body"], q["legs"]
        def neat(p, g=5):                                        # the outline as traced is a few pixels off: let in everything up to the ink line, keep the ground out
            big, sure = poly(p, grow=g), poly(p, grow=-7); bg = (deckish | waterish) & ~sure; n, lb = cv2.connectedComponents((bg & big).astype(np.uint8), connectivity=4); ring = big & ~poly(p, grow=g-2); out = np.zeros(n, bool); out[np.unique(lb[ring])] = True; out[0] = False; m = big & ~out[lb]
            n, lb, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2)))); return lb == 1+np.argmax(st[1:, 4])
        b = neat(body); cut(name, b); hole |= b
        for i, l in enumerate(legs): m = neat(l, 4); hole |= m; cut(f"{name}{i}", m)
    y0, y1, x0, x1 = [v*S for v in (1205, 1362, 60, 800)]; box = np.zeros((H, W), bool); box[y0:y1, x0:x1] = True; rough = poly([(64, 1270), (130, 1262), (210, 1215), (300, 1218), (300, 1275), (560, 1300), (690, 1318), (800, 1342), (780, 1352), (560, 1342), (300, 1318), (120, 1318), (64, 1290)]); calm = low(im[y0:y1, x0:x1], ~rough[y0:y1, x0:x1], 24)
    d = np.zeros((H, W), f32); d[y0:y1, x0:x1] = np.abs(cv2.GaussianBlur(im[y0:y1, x0:x1], (0, 0), .7)-calm).max(2); things = (d > 34) & rough; n, lb, st, _ = cv2.connectedComponentsWithStats(things.astype(np.uint8)); keep = st[:, 4] > 60; keep[0] = False; things = keep[lb]
    sail = poly(*parts.SAILOR, grow=4) & (things | poly(parts.SAILOR[0], grow=-3)); sail = cv2.morphologyEx(sail.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))) > 0; cut("sailor", sail, .7); rest = things & ~poly(parts.SAILOR[0], grow=2); mend = dry.copy(); cut("raft", cv2.morphologyEx(rest.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3))) > 0, .7, mend)
    raft = cv2.dilate(things.astype(np.uint8), np.ones((9, 9))) > 0; clean = dry.copy(); borrow(clean, raft, 0, -330)
    cards = np.zeros((H, W), bool)
    for name, (a, t, r, l) in parts.CARDS.items():
        m = np.zeros((H, W), bool); m[t*S:l*S, a*S:r*S] = True; col = lab[..., 1] > 138 if name != "yellow" else (lab[..., 2] > 138)
        near = np.zeros((H, W), bool); near[(t-8)*S:(l+8)*S, (a-8)*S:(r+8)*S] = True; g = cv2.morphologyEx((col & near).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25))) > 0; g = cv2.morphologyEx(g.astype(np.uint8), cv2.MORPH_OPEN, np.ones((41, 41))) > 0
        g &= (g.sum(0) > .55*g.sum(0).max())[None] & (g.sum(1) > .55*g.sum(1).max())[:, None]
        if name == "yellow": g &= xs[None] < 1411
        print(name, np.ptp(np.where(g)[1])/S, np.ptp(np.where(g)[0])/S); g = cv2.dilate(g.astype(np.uint8), np.ones((5, 5))) > 0; cut(name, g, .8, base); cards |= g
    title = np.zeros((H, W), bool); title[120:740, 2290:2870] = True; title[50:1070, 2770:3104] = True; strip = np.zeros((H, W), bool); strip[230:1170, :64] = True; borrow(clean, strip, 90, 0, 30); borrow(clean, title, -900, 0, 40)
    # ---------- what is what ----------
    L = np.where(yy < tree, SKY, np.where(yy < shore, FAR, WATER)).astype(np.uint8); sm = cv2.GaussianBlur(dry, (0, 0), 1.2); lb2 = cv2.cvtColor(sm, cv2.COLOR_BGR2LAB).astype(int)
    edge = (np.abs(yy-tree) < 26) | (np.abs(yy-shore) < 9)       # tree tops and waterline: the traced line is rough, the print knows better
    lvl = cv2.blur(cv2.cvtColor(clean, 6), (9, 9)).astype(f32); up = cv2.blur(np.where(yy < tree-14, lvl, 0).astype(f32), (1, 1)); s_row = np.array([np.median(lvl[max(int((t-34)*S), 0):int((t-22)*S), i]) for i, t in enumerate(tree[0])]); f_row = np.array([np.median(lvl[int((t+26)*S):int((t+44)*S), i]) for i, t in enumerate(tree[0])]); s_row, f_row = [cv2.GaussianBlur(v.astype(f32)[None], (0, 0), 60)[0] for v in (s_row, f_row)]
    z = (np.abs(yy-tree) < 26) & (yy < shore-8); L[z] = np.where(lvl > (s_row+f_row)[None]/2, SKY, FAR)[z]; k = cv2.getStructuringElement(2, (15, 15)); a = cv2.morphologyEx(cv2.morphologyEx((L == SKY).astype(np.uint8), cv2.MORPH_OPEN, k), cv2.MORPH_CLOSE, k) > 0; L[(L <= FAR)] = np.where(a, SKY, FAR)[L <= FAR]
    z = np.abs(yy-shore) < 12; L[z] = np.where(lb2[..., 0] > 160, WATER, FAR)[z]
    pink = (lb2[..., 1] > 134) & (lb2[..., 2] > 132) & (lb2[..., 0] > 90); dark = lb2[..., 0] < 112; navy = (sm[..., 0].astype(int)-sm[..., 2] > .36*(sm.max(2).astype(int)+12)) & (yy > 2200); navy = cv2.morphologyEx(navy.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))) > 0; near_pink = cv2.dilate(cv2.morphologyEx(pink.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))), cv2.getStructuringElement(2, (13, 13))) > 0
    band = (yy > ft-7) & (yy < fb+4); L[band & (pink | (dark & near_pink))] = RAIL; L[(yy >= fb+4) & (yy < nt+3)] = DECK; L[(yy > fb-16) & (yy < fb+10) & deckish] = DECK; band = (yy >= nt-7) & (yy < nb+30); L[band] = DECK; L[band & (pink | (dark & near_pink))] = RAIL
    under = yy > nb-3; grey = ~navy & (sm.max(2).astype(int)-sm.min(2) < 34) & (lb2[..., 0] < 125); wood = cv2.morphologyEx(cv2.morphologyEx(grey.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7))), cv2.MORPH_OPEN, cv2.getStructuringElement(2, (7, 7))) > 0
    pale = (lb2[..., 2] > 138) & (lb2[..., 0] > 150); u = (yy > nb-3); L[u & wood] = TIMBER; L[u & ~wood & ~pale] = WATER; L[u & pale & (yy < nb+34)] = RAIL; L[(yy > nb-14) & (yy < nb+34) & pale] = RAIL
    n, lb, st, _ = cv2.connectedComponentsWithStats((L == TIMBER).astype(np.uint8)); small = st[:, 4] < 900; small[0] = False; L[small[lb]] = WATER; n, lb, st, _ = cv2.connectedComponentsWithStats(((L == WATER) & (yy > nt-8)).astype(np.uint8)); small = st[:, 4] < 2600; small[0] = False; small = small[lb]; L[small] = np.where(yy < nb+24, RAIL, TIMBER)[small]
    L[cv2.dilate((hole).astype(np.uint8), np.ones((9, 9))) > 0] = 0; L[cv2.dilate((cards & (yy > 1500)).astype(np.uint8), np.ones((9, 9))) > 0] = 0; clean = np.where((L == 0)[..., None], cv2.resize(cv2.inpaint(cv2.resize(clean, (W//4, H//4), interpolation=cv2.INTER_AREA), (cv2.resize(((L == 0)*255).astype(np.uint8), (W//4, H//4), interpolation=cv2.INTER_AREA) > 0).astype(np.uint8), 4, cv2.INPAINT_TELEA), (W, H)), clean)
    cv2.imwrite(B+"label.png", cv2.resize(L, (W//2, H//2), interpolation=cv2.INTER_NEAREST)); cv2.imwrite(B+"clean.png", clean)
    # ---------- tones ----------
    lin = clean.astype(f32); rows = lambda m, a, b, n: [np.median(lin[int(y*S):int(y*S)+max(int((b-a)/n*S), 2)][m[int(y*S):int(y*S)+max(int((b-a)/n*S), 2)]], 0) if m[int(y*S):int(y*S)+max(int((b-a)/n*S), 2)].sum() > 40 else None for y in np.linspace(a, b-(b-a)/n, n)]
    def full(r):
        ok = [i for i, v in enumerate(r) if v is not None]; return [[round(float(np.interp(i, ok, [r[j][k] for j in ok]))/255, 4) for k in (2, 1, 0)] for i in range(len(r))]
    far_rows = full(rows(L == FAR, 590, 1080, 24)); tones = dict(sky=full(rows(L == SKY, 0, 860, 64)), water=full(rows(L == WATER, 850, 2467, 96)), far=far_rows, cuts=meta, trees=[float(np.argmax(L[:, min(int(x*S), W-1)] == FAR)/S) for x in np.linspace(0, 1599, 200)]); json.dump(tones, open(B+"tones.json", "w"))
    col = np.array([[0, 0, 255], [255, 190, 120], [150, 90, 60], [220, 230, 180], [60, 60, 60], [120, 120, 240], [150, 240, 250]], np.uint8); v = np.hstack([cv2.resize(q, (W//4, H//4), interpolation=cv2.INTER_AREA) for q in (dry, clean, col[L])]); cv2.imwrite(f"{D}/look/build.png", v); print({k: round(float((L == k).mean()), 3) for k in range(7)})
    sheet = np.full((900, 1900, 3), (120, 200, 120), np.uint8); x = 10
    for n in ("women", "man", "two", "mat"):
        for j, q in enumerate([n]+[f"{n}{i}" for i in range(len(parts.FOLK[n]["legs"]))]):
            c2 = cv2.imread(B+f"cut_{q}.png", -1); h, w = c2.shape[:2]; a = c2[..., 3:]/255; yo = 10 if j == 0 else 500; xo = x if j == 0 else x+90*(j-1)
            r = sheet[yo:yo+h, xo:xo+w]; r[:] = (r*(1-a[:r.shape[0], :r.shape[1]])+c2[:r.shape[0], :r.shape[1], :3]*a[:r.shape[0], :r.shape[1]]).astype(np.uint8)
        x += 460
    cv2.imwrite(f"{D}/look/cuts.png", sheet)
