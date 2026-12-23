"""Stage 2: The Falling Rocket itself. Run bridge.py first."""
from sheet import *
T = lambda pts, f=1., x0=0, y0=0: [((x0+x*f-20)*1.0241, (y0+y*f-6.4)*1.0241) for x, y in pts]        # my notes were taken on the uncropped scan
V = lambda pts: T(pts, 1600/1200)                                                                    # ... and on a 1200 px copy of it
SKY, SMOKE, TREE, GLARE, WATER, SHORE = 1, 8, 6, 7, 9, 10
p = painting(); K = p.K; W, H = p.W, p.H; cls = p.cls
# ---------- people ----------
FIGS = [T([(205,110),(235,96),(262,108),(270,150),(262,180),(300,205),(343,215),(345,250),(330,320),(360,355),(372,400),(365,460),(340,510),(400,560),(370,640),(320,655),(240,680),(165,668),(160,575),(205,555),(188,510),(215,490),(215,400),(205,330),(180,260),(180,235),(215,200),(235,175),(205,150)], .442, 120, 1680),
        T([(932,140),(968,122),(1000,135),(1018,190),(1015,235),(1045,290),(1085,390),(1100,440),(1085,530),(1005,548),(1025,590),(1040,620),(1010,658),(960,652),(930,655),(850,692),(770,672),(758,640),(850,600),(890,560),(885,470),(860,400),(832,372),(880,330),(895,270),(915,220),(938,190)], .416, 500-679*.416, 1700),
        T([(1615,180),(1655,130),(1692,148),(1737,180),(1744,232),(1718,248),(1727,300),(1702,338),(1660,350),(1700,370),(1812,396),(1785,422),(1797,470),(1770,502),(1732,512),(1737,550),(1762,640),(1778,697),(1593,692),(1603,560),(1638,550),(1648,510),(1608,430),(1620,405),(1653,395),(1643,345),(1598,320),(1588,260),(1598,235),(1623,200)], .45, 1230-1400*.45, 1780)]
people = np.zeros((H, W), np.uint8); figm = []
for f in FIGS: m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(np.array(f)).astype(np.int32)], 1); figm.append(m); people |= m
# ---------- labels ----------
cls[:] = SKY; p.poly(WATER, [(-5, 1519), (W+5, 1519), (W+5, H), (-5, H)])
p.poly(SMOKE, V([(250,330),(330,370),(450,420),(470,560),(540,640),(640,640),(700,700),(660,800),(610,880),(570,960),(530,1010),(550,1100),(565,1192),(420,1185),(420,1140),(470,1125),(470,1080),(450,1040),(420,1010),(355,1000),(355,880),(355,830),(385,800),(370,740),(345,690),(340,620),(300,550),(265,480),(250,400)]))
p.poly(TREE, V([(-9,75),(70,95),(110,165),(170,200),(215,260),(245,330),(258,400),(265,480),(300,550),(340,620),(345,690),(370,740),(385,800),(355,830),(355,1000),(420,1010),(450,1040),(470,1080),(470,1125),(420,1145),(310,1140),(300,1095),(180,1085),(90,1110),(30,1110),(-9,1100)]))
p.poly(GLARE, V([(-9,1085),(60,1080),(180,1075),(300,1088),(320,1140),(420,1140),(470,1120),(520,1125),(545,1192),(470,1196),(330,1212),(240,1194),(-9,1194)]))
p.poly(SHORE, [(-5,1826),(60,1786),(120,1757),(250,1745),(330,1750),(395,1768),(417,1814),(471,1891),(558,1967),(656,2027),(809,2049),(963,2065),(1290,2082),(1605,2103),(1605,H+5),(-5,H+5)])
lab1 = lab_of(cv2.GaussianBlur(p.small, (0, 0), 3)); near = cv2.dilate((cls == SHORE).astype(np.uint8), np.ones((61, 61), np.uint8)) & cv2.dilate((cls == WATER).astype(np.uint8), np.ones((61, 61), np.uint8)) & (1-cv2.dilate(people, np.ones((25, 25), np.uint8)))   # near the waterline the colour decides: sand is yellow, water green
yy = np.mgrid[0:H, 0:W][0]; sand = cv2.medianBlur((lab1[..., 2] > 8.5).astype(np.uint8), 31); mm = (near > 0) & (yy > 1735) & (yy < 2100); cls[mm] = np.where(sand[mm] > 0, SHORE, WATER); p.show_labels()
# ---------- off the canvas: people first, then every spark and lamp ----------
orig = p.big.copy(); cv2.imwrite(f"{p.web}/whole.jpg", cv2.resize(orig, None, fx=2300/orig.shape[0], fy=2300/orig.shape[0], interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 84])
speck, lab0, dif = find_specks(orig, K); up = lambda m: cv2.resize(m.astype(np.uint8), (orig.shape[1], orig.shape[0]), interpolation=cv2.INTER_NEAREST) > 0
glare = up(cv2.erode((cls == GLARE).astype(np.uint8), np.ones((3, 3)))); keepout = glare | up((yy > 2092) | cv2.dilate(people, np.ones((9, 9), np.uint8)) > 0) | up(((cls == SHORE) & (yy > 1700)))
lb, n = nd.label(speck, np.ones((3, 3))); area = nd.sum(speck, lb, range(n+1)); inside = nd.maximum(keepout, lb, range(n+1)); r = range(n+1); warm, peak = nd.mean(lab0[..., 2], lb, r), nd.maximum(dif[..., 0], lb, r); at = np.array(nd.center_of_mass(speck, lb, range(1, n+1))); cy1 = np.r_[0, at[:, 0]]/K; cx1 = np.r_[0, at[:, 1]]/K
ok = (area > 20) & (((warm > 15) & (peak > 13)) | ((area > 60) & (peak > 24))) & (np.asarray(inside) == 0) & ((area < 420) | (cy1 < 700) | ((cx1 < 230) & (cy1 < 1430)) | (cx1 > 850)); ok &= (cy1 < 1540) | ((cx1 > 1240) & (np.abs(cy1-1619) < 14) & (area > 40)); ok[0] = False             # not the craquelure, not the dust, not the lit smoke
speck = ok[lb]
p.big = shift_heal(orig, cv2.dilate(speck.astype(np.uint8), np.ones((7, 7), np.uint8))); p.refresh(); soft = p.big.copy(); print("specks", int(ok.sum()))
p.heal(cv2.dilate(people, np.ones((7, 7), np.uint8)), patch=30, tries=300, reach=300); p.save("healed.png", cv2.resize(p.big, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
sheet = Sheet()
LAMPS = [np.array(q) for q in V([(887,1137),(932,1137),(987,1137),(1088,1140),(1175,1139),(947,1190),(1000,1188),(1060,1190),(1120,1191),(1185,1190)])]
ROWS = [(1233, 485, 680, "row"), (1293, 540, 690, "row"), (837, 640, 735, "row"), (916, 640, 735, "row"), (844, 385, 465, "row")]
lb, n = nd.label(cv2.dilate(speck.astype(np.uint8), np.ones((3, 3), np.uint8)), np.ones((3, 3))); d1, d0 = lab_of(orig), lab_of(p.big); dE = np.linalg.norm((d1-d0)*[.7, 1, 1], axis=2)
for i, sl in enumerate(nd.find_objects(lb)):
    P = 3; y0, y1, x0, x1 = max(sl[0].start-P, 0), min(sl[0].stop+P, orig.shape[0]), max(sl[1].start-P, 0), min(sl[1].stop+P, orig.shape[1]); here = cv2.dilate((lb[y0:y1, x0:x1] == i+1).astype(np.uint8), np.ones((3, 3), np.uint8)); e = dE[y0:y1, x0:x1]*here; top = np.percentile(e[here > 0], 92)
    a = np.clip(cv2.GaussianBlur(smooth(.18, .55, e/max(top, 1)).astype(np.float32), (0, 0), .7), 0, 1); a[[0, -1]] = 0; a[:, [0, -1]] = 0; F = unmix(orig[y0:y1, x0:x1], p.big[y0:y1, x0:x1], a); w = a.sum()+1e-6; ys, xs = np.mgrid[y0:y1, x0:x1]; cx, cy = float((xs*a).sum()/w/K), float((ys*a).sum()/w/K); col = (F*a[..., None]).sum((0, 1))/w; ox, oy = cx/1.0241+20, cy/1.0241+6.4
    what = "spark"
    if min(np.hypot(*(q-[cx, cy])) for q in LAMPS) < 26: what = "lamp"
    elif any(abs(oy-r[0]) < 12 and r[1] < ox < r[2] for r in ROWS): what = "row"
    elif np.hypot(ox-157, oy-1317) < 25: what = "lamp"
    sheet.add(F, a, what, box=[round(v/K, 2) for v in (x0, y0, x1, y1)], col=[int(v) for v in col[::-1]], paint=round(float(w/K/K), 1))
for m, poly in zip(figm, FIGS):                                       # see-through people: how much darker (or lighter) than the shore behind them
    ys, xs = np.where(m); x0, x1, y0, y1 = [int(v*K) for v in (xs.min()-14, xs.max()+14, ys.min()-14, ys.max()+14)]; I, B = orig[y0:y1, x0:x1], p.big[y0:y1, x0:x1]; pm = cv2.resize(m.astype(np.float32), (orig.shape[1], orig.shape[0]), interpolation=cv2.INTER_LINEAR)[y0:y1, x0:x1]
    a = cv2.GaussianBlur((cv2.GaussianBlur(pm, (0, 0), 3) > .45).astype(np.float32), (0, 0), 1.8)*.9; sheet.add(unmix(I, B, a), a, "person", box=[round(v/K, 2) for v in (x0, y0, x1, y1)])
pickle.dump(dict(items=sheet.items, big=p.big, cls=cls, orig=orig), open(f"{p.build}/stage2.pkl", "wb"), protocol=4); print({g: sum(it["group"] == g for it in sheet.items) for g in ("spark", "lamp", "row", "person")})
