"""Step 3. His trees in the round. The painted trees are traced: every trunk, branch and twig becomes a line with a thickness, and each branch is sent forwards or
backwards from its trunk, so that from the painter's spot nothing changes and from anywhere else it is a tree. Writes build/trees.pkl."""
from land import *
from skimage.morphology import skeletonize
from collections import defaultdict
import heapq
# Trunks, traced by hand from the scan: base row (gives the distance), points (x, y) from the ground up. Their thickness is measured.
TRUNKS = {
  "pine": (1390, [(212, 1392), (203, 1300), (192, 1200), (183, 1100), (173, 1000), (165, 940), (157, 880), (147, 840), (150, 815), (163, 795), (160, 770), (142, 745), (128, 720), (124, 700), (122, 680), (115, 655), (108, 630), (106, 605), (103, 580)]),
  "pine2": (1340, [(268, 1340), (262, 1250), (252, 1150), (240, 1090), (228, 1060), (222, 1020), (222, 985), (215, 955), (215, 930), (213, 905)]),
  "curly": (1396, [(125, 1396), (128, 1340), (112, 1290), (97, 1260), (112, 1240), (128, 1215), (107, 1195), (111, 1160), (103, 1110), (90, 1060), (72, 1010), (55, 975), (45, 930), (45, 880), (52, 820)]),
  "left2": (1380, [(50, 1388), (48, 1300), (38, 1230), (28, 1150), (15, 1100), (10, 1020)]), "left1": (1395, [(8, 1395), (14, 1290), (12, 1200), (5, 1120), (6, 1000)]),
  "lean": (1300, [(322, 1298), (270, 1240), (215, 1190), (160, 1150), (100, 1112), (50, 1100), (3, 1095)]),
  "thin": (1280, [(362, 1278), (362, 1210), (372, 1180), (368, 1120), (355, 1060), (340, 1000), (322, 940)]),
  "snag": (1398, [(492, 1398), (478, 1330), (460, 1270), (445, 1225), (432, 1180)]), "beam": (1380, [(367, 1352), (420, 1315), (470, 1280), (520, 1258), (558, 1225)]),
  "stump": (1396, [(620, 1396), (610, 1340), (600, 1290), (585, 1235)]), "log": (1334, [(770, 1332), (810, 1312), (860, 1290), (910, 1298), (960, 1318), (1008, 1328)]),
  "far1": (1198, [(458, 1198), (445, 1120), (430, 1060), (415, 1000), (398, 942)]), "far1b": (1186, [(512, 1184), (480, 1120), (432, 1062)]), "far2": (1190, [(545, 1190), (530, 1110), (520, 1050), (510, 1000), (503, 962)]), "far3": (1146, [(652, 1146), (652, 1095), (645, 1060), (648, 1015)]),
  "big": (1386, [(1503, 1386), (1510, 1300), (1518, 1200), (1522, 1100), (1530, 1000), (1540, 940), (1550, 880), (1554, 820), (1550, 780), (1535, 745), (1537, 720), (1560, 713), (1568, 690), (1580, 665), (1580, 645)]),
  "fork": (1394, [(1415, 1394), (1425, 1300), (1427, 1220), (1420, 1160), (1422, 1100), (1420, 1050), (1405, 1000)]), "forkb": (1396, [(1462, 1396), (1447, 1330), (1437, 1285), (1428, 1255)]),
  "bend": (1368, [(1338, 1368), (1345, 1300), (1362, 1262), (1370, 1230), (1365, 1190), (1348, 1130), (1330, 1090), (1310, 1060), (1290, 1020), (1270, 980), (1252, 940), (1240, 900)]), "bendb": (1394, [(1405, 1300), (1392, 1262), (1372, 1232)]),
  "right1": (1355, [(1550, 1355), (1558, 1250), (1565, 1160), (1570, 1110), (1560, 1070), (1545, 1040)]), "right2": (1398, [(1590, 1400), (1578, 1330), (1590, 1270), (1585, 1200)]),
  "small": (1342, [(1290, 1340), (1312, 1318), (1322, 1280), (1318, 1230), (1325, 1190)]), "slant": (1372, [(1155, 1368), (1190, 1325), (1230, 1290), (1270, 1245), (1310, 1205), (1345, 1180)]), "stem": (1298, [(1256, 1298), (1262, 1220), (1265, 1140)]),
}
def trace(p, m, K=2):
    M = m > .45; W = M.shape[1]; assert W == 1600*K; dt = cv2.distanceTransform(M.astype(np.uint8), cv2.DIST_L2, 5); rng = np.random.default_rng(11); lines, puffs = [], []
    small = p.small[..., ::-1].astype(float); col = lambda x, y: small[np.clip(np.asarray(y, int), 0, p.H-1), np.clip(np.asarray(x, int), 0, 1599)]
    zone = np.zeros(M.shape, np.uint8); zt = np.zeros(M.shape, np.float32); trunks = {}
    for name, (base, pts) in TRUNKS.items():
        q = np.array(pts, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; t = np.linspace(0, s[-1], max(3, int(s[-1]/14))); xs, ys = PchipInterpolator(s, q[:, 0])(t), PchipInterpolator(s, q[:, 1])(t); z = 4096/(base-HOR); r = []
        for i, (x, y) in enumerate(zip(xs, ys)):                       # slide each point to the middle of the painted trunk and measure it
            a, b = int(np.clip(x*K, 12, W-13)), int(np.clip(y*K, 12, M.shape[0]-13)); w = dt[b-12:b+13, a-12:a+13]; j = np.unravel_index(np.argmax(w-.25*np.hypot(*np.mgrid[-12:13, -12:13])), w.shape); xs[i] += .7*(j[1]-12)/K*(0 < i < len(xs)-1); ys[i] += .5*(j[0]-12)/K*(0 < i < len(xs)-1); r.append(max(w[j]/K, 1.2))
        r = np.array(r); r = np.minimum(r, gaussian_filter(np.maximum(r, 1.2), 1.2)*1.15); zs = np.full(len(xs), z); lean = rng.normal(0, .10); zs = z+lean*np.linspace(0, 1, len(xs))*(ys[0]-ys)*z/F*.6
        if name == "beam": zs = z+np.linspace(.35, -.45, len(xs))
        if name == "lean": zs = z+np.linspace(0, .9, len(xs))
        if name == "slant": zs = z+np.linspace(-.2, 1.1, len(xs))
        if name == "log": zs = z+np.linspace(-.18, .22, len(xs))
        trunks[name] = (xs, ys, zs, r); lines.append(dict(x=xs, y=ys, z=zs, r=r, r2=r*np.linspace(1, .72, len(r)), free=0, rank=0., rgb=col(xs, ys).mean(0), trunk=name))
        for i in range(len(xs)-1): c = (int(round((xs[i]+xs[i+1])/2*K)), int(round((ys[i]+ys[i+1])/2*K))); rr = int((r[i]+1.5)*K); cv2.circle(zone, c, rr, 1, -1); cv2.circle(zt, c, rr, float(zs[i]), -1)
    thick = cv2.dilate(dt, cv2.getStructuringElement(2, (45*K//2*2+1,)*2))
    # Crowns: the thick dark clouds that are not trunk.
    e = cv2.getStructuringElement(2, (13*K//2*2+1,)*2); op = cv2.morphologyEx(M.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(2, (10*K+1,)*2)); crown = op & (1-cv2.dilate(zone, np.ones((5, 5), np.uint8))); yy = np.arange(M.shape[0])[:, None]/K; crown[(yy > 1050)[:, 0]] = 0
    n, lb, st, _ = cv2.connectedComponentsWithStats(crown); crown[(st[:, 4] < 900)[lb]] = 0; n, lb, st, cen = cv2.connectedComponentsWithStats(crown); print("crowns", n-1)
    sk = skeletonize(M) & (zone == 0) & (cv2.erode(crown, np.ones((3, 3), np.uint8)) == 0)
    # Follow the thin black line from fork to fork.
    ys, xs = np.where(sk); at = {(y, x): i for i, (y, x) in enumerate(zip(ys.tolist(), xs.tolist()))}; nb8 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    def nbrs(q):
        o = [(q[0]+a, q[1]+b) for a, b in nb8[:4] if (q[0]+a, q[1]+b) in at]; return o+[(q[0]+a, q[1]+b) for a, b in nb8[4:] if (q[0]+a, q[1]+b) in at and not ((q[0]+a, q[1]) in at or (q[0], q[1]+b) in at)]
    G = {q: nbrs(q) for q in at}; nodes = {q for q, v in G.items() if len(v) != 2}; seen = set(); chains = []
    for q in nodes:
        for v in G[q]:
            if (q, v) in seen: continue
            c = [q, v]
            while c[-1] not in nodes: nx = [u for u in G[c[-1]] if u != c[-2]]; (c.append(nx[0]) if nx else nodes.add(c[-1]))
            seen.add((c[0], c[1])); seen.add((c[-1], c[-2])); chains.append(c)
    chains = [c for c in chains if len(c) > 3*K]; print("branches", len(chains))
    ends = defaultdict(list); key = lambda q: (q[0]//5, q[1]//5)
    for i, c in enumerate(chains):
        for side in (0, -1): ends[key(c[side])].append((i, side))
    def around(q): return [e for a in (-1, 0, 1) for b in (-1, 0, 1) for e in ends[(q[0]//5+a, q[1]//5+b)]]
    # Depth: start where a branch leaves its trunk and hand it on from branch to branch, each turning a little forwards or back.
    solid = cv2.dilate(zone, np.ones((9, 9), np.uint8)); far = cv2.distanceTransformWithLabels(1-zone, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1]; zy, zx = np.where(zone > 0); lut = np.zeros(far.max()+1, np.float32); lut[far[zy, zx]] = zt[zy, zx]
    done, heap = {}, []; tick = 0; loose = {}; kids = defaultdict(int)
    for i, c in enumerate(chains):
        for side in (0, -1):
            if solid[c[side]]: heapq.heappush(heap, (0, tick, i, side, float(lut[far[c[side]]]), float(rng.normal(0, .75)), float(lut[far[c[side]]]))); tick += 1
    def run():
        nonlocal tick, fresh
        while heap:
            cost, _, i, side, z, sl, home = heapq.heappop(heap)
            if i in done: continue
            c = chains[i] if side == 0 else chains[i][::-1]; L = len(c)/K*z/F; z1 = np.clip(z+sl*L, home-1.3, home+1.5); done[i] = (side, z, z1, cost); fresh.append(i)
            for j, s2 in around(c[-1]):
                if j not in done: kids[i] += 1; heapq.heappush(heap, (cost+len(c), tick, j, s2, float(z1), float(np.clip(.62*sl+rng.normal(0, .55), -1.5, 1.5)), home)); tick += 1
    fresh = []; run()
    for i in sorted(range(len(chains)), key=lambda i: -len(chains[i])):  # twigs that hang free in the picture: on the nearest tree, a little behind it
        if i in done: continue
        c = chains[i]; side = 0 if c[0][0] > c[-1][0] else -1; q = c[side]; z = float(lut[far[q]]); heapq.heappush(heap, (400, tick, i, side, z+abs(rng.normal(0, .5)), float(rng.normal(0, .25)), z)); tick += 1; fresh = []; run(); size = sum(len(chains[j]) for j in fresh)/K
        for j in fresh: loose[j] = size
    zfield = zt.copy(); have = zone.copy()
    for i, c in enumerate(chains):
        side, z0, z1, cost = done[i]; c = c if side == 0 else c[::-1]; a = np.array(c, float)/K; n2 = max(2, int(round(len(c)/K/7))+1); sm = np.stack([gaussian_filter(a[:, j], 2., mode="nearest") for j in (1, 0)], -1); sm[0], sm[-1] = a[0, ::-1], a[-1, ::-1]; idx = np.linspace(0, len(c)-1, n2).round().astype(int); u = np.linspace(0, 1, n2); z = np.linspace(z0, z1, n2)+np.sin(u*np.pi)*rng.normal(0, .10)*len(c)/K*z0/F+np.sin(u*2*np.pi)*rng.normal(0, .05)*len(c)/K*z0/F
        rr = np.array([dt[q] for q in c]); rr = gaussian_filter(rr, 2., mode="nearest")[idx]/K; rgb = col(a[:, 1], a[:, 0]); tip = .22 if not kids[i] else .8; lines.append(dict(x=sm[idx, 0], y=sm[idx, 1], z=z, r=np.maximum(rr*.92, .45), r2=np.maximum(np.minimum(rr, np.median(rr)*1.15)*.88, .4)*np.linspace(1, tip, n2)**.8, free=int(i in loose and loose[i] < 110), rank=min(.95, .15+cost/K/420+(.25 if rr.max() < 1.3 else 0)), rgb=rgb[np.argsort(rgb.sum(1))[:max(1, len(rgb)//2)]].mean(0), trunk=None))
        for j in range(n2-1): cv2.line(zfield, tuple(int(v*K) for v in sm[idx[j]]), tuple(int(v*K) for v in sm[idx[j+1]]), float(z[j]), max(2, int(2*rr[j]*K)+3)); cv2.line(have, tuple(int(v*K) for v in sm[idx[j]]), tuple(int(v*K) for v in sm[idx[j+1]]), 1, max(2, int(2*rr[j]*K)+3))
    lab2 = cv2.distanceTransformWithLabels(1-have, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1]; hy, hx = np.where(have > 0); lz = np.zeros(lab2.max()+1, np.float32); lz[lab2[hy, hx]] = zfield[hy, hx]; zmap = lz[lab2]      # how far away the tree at each spot is
    firm = np.ones(M.shape, np.uint8); [cv2.line(firm, tuple(int(v*K) for v in (l["x"][i], l["y"][i])), tuple(int(v*K) for v in (l["x"][i+1], l["y"][i+1])), 0, 2) for l in lines if not l["free"] for i in range(len(l["x"])-1)]; firm = cv2.distanceTransform(firm, cv2.DIST_L2, 5)/K
    for j in range(1, n):
        x0, y0, w, h, area = st[j]; held = firm[lb == j].min() < 9; z = float(np.median(zmap[lb == j])); pts = []; tries = 0; step = 7*K
        ys2, xs2 = np.where(lb == j); order = rng.permutation(len(ys2)); taken = np.zeros((h//step+3, w//step+3), int)
        for o in order:
            a, b = (ys2[o]-y0)//step, (xs2[o]-x0)//step
            if taken[a, b] >= 3: continue
            taken[a, b] += 1; x, y = xs2[o]/K, ys2[o]/K; t = dt[ys2[o], xs2[o]]/K; dep = rng.normal(0, .55)*min(1.1, np.sqrt(area)/K*z/F*.55, 1.6*thick[ys2[o], xs2[o]]/K*z/F); puffs.append([x, y, z+dep, max(3.2, min(t*1.15, 12)), float(held)])
    print("lines", len(lines), "pieces", sum(len(l["x"])-1 for l in lines), "puffs", len(puffs)); return lines, puffs, zmap, trunks, zone, crown
def grown(p, d):
    f = f"{HERE}/build/trees.pkl"; src = open(f"{HERE}/trees.py").read()+d["src"]
    if os.path.exists(f):
        t = pickle.load(open(f, "rb"))
        if t["src"] == src: return t
    lines, puffs, zmap, trunks, zone, crown = trace(p, d["m"]); t = dict(src=src, lines=lines, puffs=puffs, zmap=zmap, trunks=trunks, zone=zone, crown=crown); pickle.dump(t, open(f, "wb"), protocol=4); return t
if __name__ == "__main__":
    p, d = prepare(); t = grown(p, d); v = np.full((p.H*2, 3200, 3), 255, np.uint8); lo, hi = 7.3, 11.; cm = cv2.applyColorMap(np.arange(256, dtype=np.uint8), cv2.COLORMAP_TURBO).reshape(-1, 3)
    for x, y, z, r, *_ in t["puffs"]: cv2.circle(v, (int(x*2), int(y*2)), int(r*2), tuple(int(c) for c in cm[int(np.clip((z-lo)/(hi-lo)*255, 0, 255))]), 1)
    for l in t["lines"]:
        for i in range(len(l["x"])-1): cv2.line(v, (int(l["x"][i]*2), int(l["y"][i]*2)), (int(l["x"][i+1]*2), int(l["y"][i+1]*2)), tuple(int(c) for c in cm[int(np.clip((l["z"][i]-lo)/(hi-lo)*255, 0, 255))]), max(1, int(l["r"][i]*4)))
    cv2.imwrite(f"{HERE}/build/traced.png", v); cv2.imwrite(f"{HERE}/build/tracedL.png", v[1040:2818, 0:1340]); cv2.imwrite(f"{HERE}/build/tracedR.png", v[1200:2818, 2240:3200])
