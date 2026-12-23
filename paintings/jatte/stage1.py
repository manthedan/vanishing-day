"""Stage 1: what lies behind the people (labels), the people cut out with their hidden parts painted in, and the empty island they leave behind."""
from masks import *; import land
SKY, FAR, WATER, SUN, SHADE, SAND, LEFT, MID, WOOD, EDGE, SMALL = 1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16
SHORE = [(0,668),(14,660),(75,632),(135,607),(170,588),(208,560),(212,500),(228,470),(247,455),(285,405),(340,380),(457,350),(530,338),(575,322),(640,312),(700,300),(735,291),(800,286),(852,286),(870,291),(900,275),(950,262),(985,254),(1020,250),(1048,247),(1095,240),(1101,222),(1600,222)]
def labels(p, lifted):
    """Kinds as if nobody were there. Soft edges (leaves against the sky, sun against shade) follow the paint."""
    H, W = p.H, 1600; c = p.cls; c[:] = SKY; L = lab_of(cv2.GaussianBlur(p.small, (0, 0), 2.6)); l, a, b = [L[..., i] for i in range(3)]; yy, xx = np.mgrid[0:H, 0:W]
    p.poly(FAR, [(0,146),(14,144),(60,140),(70,138),(70,98),(80,92),(94,92),(102,100),(104,142),(130,150),(150,158),(175,148),(220,148),(700,160),(1100,190),(1100,232),(0,232)]); p.poly(WATER, [(0,229),(560,226),(760,223),(1000,221),(1100,224),(1100,300),(700,420),(200,700),(0,700)])
    ground = np.zeros((H, W), np.uint8); cv2.fillPoly(ground, [np.array(SHORE+[(1600, H), (0, H)], np.int32)], 1); soft = lambda m, s: cv2.GaussianBlur(m.astype(np.float32), (0, 0), s) > .5
    # sun or shade: by lightness where the grass can be seen, carried across along each row behind the people
    seen = (ground > 0) & ~lifted; val = np.where(seen, l, np.nan); fill = np.zeros((H, W), np.float32)
    hand = np.zeros((H, W), np.uint8); fill = np.where(seen, l, 70.)
    for q in [[(0,836),(100,826),(200,802),(300,784),(450,742),(585,712),(700,690),(780,680),(900,668),(1000,655),(1120,648),(1600,644),(1600,H),(0,H)], [(1095,518),(1150,508),(1250,504),(1330,492),(1420,480),(1600,478),(1600,534),(1300,535),(1130,533)], [(845,393),(905,388),(1000,379),(1100,378),(1300,378),(1300,392),(1200,395),(1000,396),(880,400)], [(800,320),(860,314),(1000,310),(1300,310),(1300,326),(1000,324)], [(890,357),(1000,355),(1240,355),(1240,360),(900,361)], [(1040,272),(1290,272),(1290,281),(1040,281)], [(745,594),(800,606),(925,590),(1000,580),(996,566),(870,570),(790,588)], [(553,488),(560,514),(620,496),(692,472),(692,451),(620,464)], [(455,470),(492,462),(492,474),(470,484)], [(548,446),(575,432),(575,444),(552,452)]]: cv2.fillPoly(hand, [np.array(q, np.int32)], 1)
    fill = np.where(~seen & (hand > 0), 40., fill); shade = soft(cv2.GaussianBlur(fill.astype(np.float32), (0, 0), 2) < 53, 2.2); c[ground > 0] = SUN; c[(ground > 0) & shade] = SHADE
    sand = (ground > 0) & ~lifted & (l > 64) & (b < 27) & (yy < 690) & ((xx < 560) | (yy < 300)) & (xx < 860); c[soft(sand, 2)] = SAND
    # leaves: the great tree on the left hangs over the bank and the river
    leafy = (l < 66) & ((b > 14) | (l < 52)); zone = np.zeros((H, W), np.uint8); cv2.fillPoly(zone, [np.array([(175,11),(170,75),(195,150),(215,165),(232,198),(240,240),(290,275),(330,262),(372,240),(420,240),(436,215),(478,205),(600,198),(600,11)], np.int32)], 1); c[(zone > 0) & soft(leafy | (xx > 262) & (yy < 190), 2.4)] = LEFT
    p.poly(MID, [(590,11),(1290,11),(1290,222),(1104,222),(1102,200),(1060,190),(1040,196),(1020,190),(985,236),(960,214),(925,186),(900,196),(860,202),(740,202),(640,196),(612,176),(590,160)]); p.poly(WOOD, [(1290,11),(1600,11),(1600,357),(1360,357),(1318,344),(1290,312),(1262,264),(1236,222),(1262,150)]); p.poly(15, [tuple(np.int32([942+182*np.cos(t), 885+50*np.sin(t)-8*np.cos(t)])) for t in np.linspace(0, 6.28, 40)], [(836,1053),(850,1036),(900,1020),(950,1014),(1000,1020),(1050,1040),(1056,1053)])
    small = [[(1030,252),(1028,228),(1036,212),(1042,228),(1050,252)], [(1138,216),(1147,206),(1158,214),(1154,254),(1144,254)], [(818,280),(818,240),(828,240),(842,262),(842,282)], [(853,290),(858,262),(866,240),(876,240),(878,288)], [(884,290),(890,266),(900,266),(904,284)], [(890,250),(905,232),(908,206),(914,196),(921,232),(950,246),(948,260),(910,258)], [(1060,196),(1060,226),(1068,226),(1068,196)], [(1150,184),(1154,222),(1160,222),(1158,184)], [(1160,228),(1172,228),(1170,180),(1162,180)]]
    p.feet = [(i+20, max(q[1] for q in s)) for i, s in enumerate(small)]; [p.poly(i+20, s) for i, s in enumerate(small)]
    c[:, :14] = EDGE; c[:, 1585:] = EDGE; c[:11] = EDGE; c[1053:] = EDGE
def complete(im, vis, full, fills=()):
    """Paint in the part of a figure that something hides: colour carried on from the nearest visible paint, along rows first, with the grain of its own brushwork laid over."""
    h, w = vis.shape; out = im.copy().astype(np.float32); todo = (full > 0) & (vis == 0)
    if vis.sum() == 0: return out
    core = cv2.erode(vis, np.ones((5, 5), np.uint8)); core = core if core.sum() > 40 else vis; k = 6; wsum = cv2.GaussianBlur(core.astype(np.float32), (0, 0), k); low = cv2.GaussianBlur(im.astype(np.float32)*core[..., None], (0, 0), k)/np.maximum(wsum, 1e-3)[..., None]
    ys, xs = np.where(core); st = 7.; _, (iy, ix) = __import__("scipy.ndimage", fromlist=["x"]).distance_transform_edt(core == 0, sampling=(st, 1.), return_indices=True); base = cv2.GaussianBlur(low[iy, ix], (0, 0), 5); base[core > 0] = low[core > 0]
    for y0, y1, (a, b, c, d) in fills: base[max(0, y0):max(0, y1)] = np.where((core[max(0, y0):max(0, y1)] > 0)[..., None], base[max(0, y0):max(0, y1)], im[b:d, a:c].reshape(-1, 3).mean(0)); 
    base = cv2.GaussianBlur(base, (0, 0), 3)
    grain = im.astype(np.float32)-low; rng = np.random.default_rng(4); g = np.zeros_like(out); P = 20
    inner = cv2.erode(core, np.ones((P+3, P+3), np.uint8)); iy2, ix2 = np.where(inner); 
    if len(iy2) < 20: iy2, ix2 = ys, xs
    for y in range(0, h, P//2):
        for x in range(0, w, P//2):
            if not todo[max(0, y-P//2):y+P//2, max(0, x-P//2):x+P//2].any(): continue
            c = [(np.abs(base[y, x]-base[iy2[j], ix2[j]]).sum()+rng.random()*18, j) for j in rng.integers(0, len(iy2), 30)]; j = min(c)[1]; sy, sx = iy2[j], ix2[j]
            y0, x0 = y-P//2, x-P//2; a, b, d, e = max(0, -y0, P//2-sy), max(0, -x0, P//2-sx), min(P, h-y0, h-sy+P//2), min(P, w-x0, w-sx+P//2)
            if d > a and e > b: g[y0+a:y0+d, x0+b:x0+e] = grain[sy-P//2+a:sy-P//2+d, sx-P//2+b:sx-P//2+e]
    out[todo] = np.clip(base+g, 0, 255)[todo]; return out
def cut(p, name, vis, full, S=2, fills=()):
    """The cut-out at the scan's own resolution (or less for something small in number of dots), colour spread past its edge."""
    ys, xs = np.where(full); x0, x1, y0, y1 = xs.min()//S-3, xs.max()//S+5, max(0, ys.min()//S-3), min(p.H, ys.max()//S+5); f = p.full.shape[1]/1600; w, h = round((x1-x0)*f), round((y1-y0)*f)
    pad = cv2.copyMakeBorder(p.full, 0, 0, round(PAD*f), round(PAD*f), cv2.BORDER_REPLICATE); pc = pad[round(y0*f):round(y0*f)+h, round(x0*f):round(x0*f)+w]; rs = lambda m: (cv2.resize(m[y0*S:y1*S, x0*S:x1*S].astype(np.float32), (pc.shape[1], pc.shape[0]), interpolation=cv2.INTER_LINEAR) > .5).astype(np.uint8)
    v, u = rs(vis), rs(full); im = complete(pc, v, u, [(int((a-y0)*f), int((b-y0)*f), [int((q-o)*f) for q, o in zip(box, (x0-PAD, y0, x0-PAD, y0))]) for a, b, box in fills]); core = cv2.erode(u, np.ones((3, 3), np.uint8)); core = core if core.sum() > 20 else u; _, lb = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); yy, xx = np.where(core > 0); lut = np.zeros((lb.max()+1, 3), np.float32); lut[lb[yy, xx]] = im[yy, xx]; im = np.where(core[..., None] > 0, im, lut[lb])
    al = cv2.GaussianBlur(u.astype(np.float32), (0, 0), 1.1); return dict(img=np.dstack([im.clip(0, 255).astype(np.uint8), enc(al)]), box=[float(x0-PAD), float(y0), float(x1-PAD), float(y1)], full=full[y0*S:y1*S, x0*S:x1*S])
if __name__ == "__main__":
    p = load(); z = np.load(f"{p.build}/masks.npz"); sh = (p.H*2, (1600+2*PAD)*2); get = lambda k: np.unpackbits(z[k])[:sh[0]*sh[1]].reshape(sh); M = {n: (get(n+"_vis"), get(n+"_full")) for n in F}
    Z = {n: land.stands(F[n]) for n in M}; print({n: round(q, 1) for n, q in Z.items()})
    for n in M:                                                                            # what stands in front owns the paint
        near = [m for m in M if m != n and Z[m] < Z[n]-.004]; v = M[n][0]
        for m in near: v = v & (1-cv2.dilate(M[m][0], np.ones((3, 3), np.uint8)))
        M[n] = (v, M[n][1])
    lifted = np.zeros((p.H, 1600), np.uint8)
    for n, (v, u) in M.items(): lifted |= cv2.resize(v[:, PAD*2:-PAD*2], (1600, p.H), interpolation=cv2.INTER_AREA)
    lifted = cv2.dilate(lifted, np.ones((7, 7), np.uint8)); labels(p, lifted > 0); p.show_labels(); C = {n: cut(p, n, v, u, fills=F[n].get("fill", ())) for n, (v, u) in M.items()}
    rows, x, y, row, W = [], 0, 0, 0, 3600; sheet = np.full((3400, W, 3), 128, np.uint8)
    for n, c in C.items():
        i = c["img"]; h, w = i.shape[:2]
        if x+w > W: x, y, row = 0, y+row+6, 0
        if y+h < 3400: a = i[..., 3:]/255.; sheet[y:y+h, x:x+w] = (i[..., :3]*a+128*(1-a)).astype(np.uint8)
        x += w+6; row = max(row, h)
    cv2.imwrite(f"{p.build}/cut.png", sheet[::2, ::2]); lifted[:, :14] = 0; lifted[:, 1585:] = 0; keep = p.cls.copy(); p.cls[(p.cls == WOOD) | (p.cls == 21) | (p.cls >= 27)] = MID; p.cls[p.cls >= 20] = WATER; p.heal(lifted > 0, patch=17, tries=420, reach=200); p.cls = keep; p.save("healed.png", p.small)
    pickle.dump(dict(big=p.big, cls=p.cls, patched=p.patched, cut=C, feet=p.feet, lifted=lifted), open(f"{p.build}/stage1.pkl", "wb"), protocol=4)
