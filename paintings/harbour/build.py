import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "tools")); sys.path.insert(0, HERE)
from paint import *
import plan, figures as fig
STAGE = sys.argv[1] if len(sys.argv) > 1 else "all"
p = Painting("harbour", "harbour.jpg", hor=plan.HOR, hw=1.8, eye=plan.EYE)
SKY, WATER, GROUND, WALL, EDMA, PARASOL, LEFTQ, TREES, HOUSES, TOWER, PIER, SHEDS, RED, HILL, FARL = 1, 3, 4, 6, 7, 8, 9, 10, 11, 12, 15, 17, 18, 19, 20
BOATS = {21: 96., 22: 107., 23: 150., 24: 172., 25: 150., 26: 290., 27: 103.5, 28: 101.6, 29: 56.9, 30: 104.}; FAR_SKY = 540.                    # beyond the library sky (400), and still inside the engine's 900 when seen from the hall (900 x EYE/1.6)
line = lambda k, w, *pts: cv2.polylines(p.cls, [np.array(pts, np.int32)], False, int(k), w)
def side(xs, up, lo): return [(x, y) for x, y in up]+[(x, y) for x, y in lo][::-1]

# ---------- labels ----------
p.cls[:] = SKY
p.poly(WATER, [(0, 484), (1600, 484), (1600, 937), (0, 937)])
p.poly(HILL, [(700, 452), (735, 446), (790, 445), (850, 445), (900, 445), (950, 443), (1000, 441), (1015, 446), (1060, 445), (1110, 452), (1110, 484), (700, 484)])
p.poly(FARL, [(604, 446), (628, 441), (640, 440), (668, 444), (700, 451), (745, 460), (748, 480), (700, 484), (690, 487), (620, 488), (604, 470)])
p.poly(LEFTQ, [(0, 462), (620, 462), (628, 481), (600, 492), (560, 500), (535, 518), (430, 522), (335, 524), (330, 527), (280, 532), (220, 538), (150, 546), (100, 553), (60, 558), (0, 563)])
p.poly(HOUSES, [(0, 344), (8, 342), (17, 350), (19, 362), (30, 358), (38, 353), (52, 351), (72, 357), (79, 352), (94, 351), (93, 332), (103, 333), (110, 336), (112, 324), (119, 324), (121, 333), (136, 332), (145, 335), (160, 334), (170, 338), (225, 337), (232, 341), (252, 345), (256, 354), (268, 356), (276, 353), (310, 351), (334, 351), (336, 344), (343, 347), (346, 362), (356, 369), (372, 367), (381, 364), (388, 366), (393, 378), (408, 392), (420, 403), (434, 405), (470, 404), (483, 405), (484, 384), (492, 381), (518, 382), (520, 391), (536, 398), (545, 408), (556, 418), (570, 424), (580, 438), (586, 450), (586, 470), (0, 470)])
line(HOUSES, 5, (110, 336), (115, 322)); line(HOUSES, 5, (56, 352), (56, 344)); p.poly(HOUSES, [(134, 326), (142, 326), (142, 336), (134, 336)])
p.poly(TREES, [(0, 392), (25, 393), (38, 402), (60, 407), (75, 401), (92, 398), (97, 387), (105, 383), (112, 393), (115, 402), (123, 412), (138, 408), (150, 412), (165, 413), (180, 411), (195, 412), (205, 416), (215, 416), (228, 422), (240, 429), (262, 428), (285, 434), (300, 424), (315, 416), (330, 417), (345, 413), (348, 405), (365, 404), (385, 407), (398, 415), (405, 425), (420, 429), (440, 435), (460, 434), (485, 435), (500, 437), (520, 437), (540, 431), (555, 423), (566, 421), (574, 432), (582, 444), (590, 446), (604, 443), (625, 440), (630, 446), (622, 457), (612, 466), (560, 468), (420, 466), (330, 467), (240, 464), (165, 466), (110, 468), (80, 466), (40, 470), (0, 470)])
p.poly(TOWER, [(180, 313), (180, 304), (186, 299), (199, 300), (201, 308), (199, 314), (199, 340), (183, 340)]); line(TOWER, 6, (190, 303), (188, 280), (187, 256)); line(TOWER, 4, (194, 302), (194, 285))
p.poly(GROUND, [(925, 497), (930, 484), (960, 476), (1000, 480), (1060, 476), (1240, 474), (1330, 474), (1330, 470), (1440, 470), (1505, 500), (1600, 515), (1600, 937), (1170, 937), (1265, 890), (1415, 815), (1300, 640), (1285, 573), (1230, 560), (1172, 544), (1165, 497)])
p.poly(PIER, [(922, 497), (1000, 496), (1100, 496), (1168, 497), (1171, 543), (1150, 545), (1080, 546), (1000, 546), (918, 545)])
p.poly(SHEDS, [(1060, 462), (1078, 452), (1090, 441), (1108, 426), (1112, 424), (1115, 415), (1120, 415), (1122, 420), (1150, 420), (1172, 421), (1186, 430), (1210, 431), (1238, 432), (1242, 419), (1252, 414), (1264, 404), (1282, 400), (1300, 403), (1330, 404), (1335, 480), (1300, 478), (1230, 477), (1130, 481), (1062, 482)])
p.poly(SHEDS, [(930, 456), (953, 455), (955, 470), (975, 462), (982, 478), (975, 490), (935, 490)])                    # the hut and the cart behind the pier's end
p.poly(RED, [(1396, 425), (1418, 440), (1446, 452), (1450, 468), (1466, 470), (1470, 492), (1445, 497), (1430, 480), (1400, 450)], [(1502, 400), (1510, 390), (1520, 383), (1530, 387), (1533, 372), (1538, 369), (1543, 378), (1560, 370), (1580, 358), (1600, 350), (1600, 524), (1570, 522), (1530, 510), (1514, 500)])
p.poly(WALL, [(478, 937), (557, 897), (665, 861), (772, 824), (850, 796), (908, 778), (967, 757), (1040, 734), (1094, 719), (1142, 701), (1180, 690), (1215, 677), (1262, 668), (1266, 648), (1300, 636), (1420, 660), (1408, 690), (1413, 770), (1418, 812), (1265, 890), (1180, 937)])
# boats: hulls and sails as areas, masts, yards and stays as thin lines
p.poly(21, [(336, 492), (350, 486), (365, 484), (385, 489), (400, 495), (424, 495), (424, 521), (380, 526), (330, 527), (334, 510)], [(359, 441), (365, 440), (380, 441), (386, 462), (389, 487), (383, 489), (374, 470)]); [line(21, w, *q) for w, q in ((5, ((345, 350), (351, 400), (360, 488))), (4, ((363, 295), (368, 345), (374, 400), (382, 440), (390, 490))), (4, ((354, 344), (380, 347))), (5, ((357, 361), (390, 365))), (4, ((372, 398), (405, 402))))]
p.poly(22, [(420, 497), (433, 489), (450, 494), (465, 497), (483, 503), (500, 509), (520, 505), (534, 505), (533, 518), (500, 521), (460, 521), (432, 521), (421, 512)], [(443, 463), (447, 462), (452, 478), (457, 488), (447, 490), (442, 480)]); [line(22, w, *q) for w, q in ((5, ((443, 345), (442, 400), (440, 490))), (5, ((430, 374), (450, 376))), (4, ((452, 425), (470, 465), (488, 508))), (6, ((443, 378), (434, 400), (446, 402))))]
p.poly(23, [(527, 486), (540, 481), (555, 487), (577, 488), (579, 503), (550, 506), (530, 503)], [(543, 447), (547, 446), (552, 462), (566, 470), (572, 484), (556, 487), (545, 470)], [(559, 451), (564, 455), (570, 480), (562, 478)]); [line(23, w, *q) for w, q in ((5, ((557, 325), (555, 400), (553, 485))), (4, ((545, 376), (545, 480))))]
p.poly(24, [(578, 483), (586, 477), (606, 480), (622, 478), (628, 484), (618, 496), (596, 501), (580, 497)]); [line(24, w, *q) for w, q in ((8, ((588, 335), (589, 400), (586, 440))), (5, ((593, 325), (595, 400), (598, 478))))]
p.poly(25, [(690, 478), (698, 467), (712, 462), (722, 467), (742, 476), (746, 484), (740, 498), (722, 504), (704, 501), (694, 490)]); [line(25, w, *q) for w, q in ((5, ((714, 350), (713, 400), (708, 430), (712, 466))), (5, ((728, 395), (727, 430), (731, 468))), (4, ((702, 416), (731, 415))), (4, ((716, 440), (722, 470))))]
p.poly(26, [(736, 443), (744, 441), (752, 455), (754, 474), (747, 478), (737, 478)], [(744, 477), (772, 477), (770, 487), (750, 487)])
p.poly(27, [(782, 505), (795, 493), (812, 487), (832, 482), (848, 490), (852, 505), (850, 520), (800, 523), (784, 516)], [(789, 432), (802, 428), (808, 440), (810, 470), (802, 486), (795, 480), (790, 455)]); [line(27, w, *q) for w, q in ((5, ((812, 310), (811, 400), (812, 488))), (4, ((826, 380), (829, 440), (832, 484))), (10, ((789, 413), (788, 424))), (4, ((801, 385), (799, 430))))]
p.poly(28, [(857, 484), (862, 470), (870, 460), (882, 455), (906, 454), (918, 460), (930, 474), (933, 490), (924, 500), (921, 522), (890, 524), (858, 521), (854, 500)]); [line(28, w, *q) for w, q in ((6, ((897, 238), (898, 300), (898, 400), (898, 456))), (4, ((866, 266), (925, 272))), (4, ((872, 277), (905, 281))), (6, ((852, 325), (890, 329), (930, 331))), (4, ((872, 339), (926, 338))), (5, ((830, 358), (890, 364), (952, 369))), (6, ((832, 373), (890, 376), (946, 380))), (6, ((903, 330), (912, 390), (930, 470))), (4, ((885, 372), (872, 420), (862, 466))), (4, ((905, 345), (915, 400), (917, 455))), (4, ((928, 347), (942, 360))))]
p.poly(28, [(906, 425), (918, 421), (921, 431), (912, 438), (903, 440)])
p.poly(29, [(964, 517), (975, 521), (1000, 529), (1030, 537), (1077, 533), (1080, 548), (1072, 562), (1040, 571), (1000, 569), (976, 562), (968, 545)]); [line(29, w, *q) for w, q in ((5, ((1005, 396), (1000, 460), (996, 530))), (5, ((1038, 383), (1034, 460), (1030, 538))))]
# Edma and her parasol: a careful outline, then let the paint decide the last few pixels
E0 = [(1318, 388), (1315, 368), (1322, 352), (1340, 343), (1362, 340), (1377, 350), (1385, 368), (1384, 388), (1397, 397), (1408, 404), (1414, 418), (1402, 432), (1404, 444), (1424, 452), (1436, 466), (1441, 482), (1438, 500), (1441, 520), (1439, 548), (1452, 555), (1482, 580), (1512, 608), (1540, 638), (1556, 678), (1570, 715), (1586, 750), (1600, 772), (1600, 820), (1570, 819), (1530, 808), (1500, 800), (1465, 796), (1440, 796), (1440, 786), (1424, 780), (1411, 768), (1411, 735), (1420, 712), (1405, 690), (1402, 663), (1380, 655), (1350, 648), (1325, 645), (1312, 640), (1304, 640), (1290, 646), (1272, 654), (1264, 648), (1280, 634), (1288, 615), (1286, 580), (1288, 545), (1290, 508), (1298, 497), (1288, 492), (1284, 478), (1300, 468), (1320, 450), (1336, 440), (1328, 425), (1322, 408)]
P0 = [(1350, 336), (1362, 330), (1400, 331), (1430, 337), (1455, 349), (1474, 361), (1480, 354), (1492, 353), (1492, 364), (1484, 378), (1500, 396), (1512, 425), (1520, 455), (1523, 490), (1518, 518), (1500, 514), (1484, 500), (1470, 492), (1462, 470), (1450, 466), (1446, 454), (1420, 444), (1408, 428), (1412, 412), (1402, 402), (1386, 392), (1376, 350)]
m = np.full((p.H, p.W), cv2.GC_BGD, np.uint8); a = np.zeros_like(m); cv2.fillPoly(a, [np.array(E0, np.int32)], 1); m[cv2.dilate(a, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_PR_BGD; m[a > 0] = cv2.GC_PR_FGD; m[cv2.erode(a, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD
p.poly(PARASOL, P0); p.poly(EDMA, E0); p.show_labels()
near = (p.cls == WALL) | (p.cls == EDMA) | (p.cls == GROUND)
if STAGE == "labels": sys.exit()

# ---------- strokes and how far away they are ----------
st = p.find_strokes(size=.86); x, y, kind = st[:, 0], st[:, 1], st[:, 5].astype(int); dx, dy = p.ray(x, y); z = np.full(len(st), FAR_SKY)
HOUSE_Z = [(0, 22, 108), (22, 82, 100), (82, 168, 118), (168, 200, 122), (200, 250, 135), (250, 272, 138), (272, 346, 148), (346, 400, 165), (400, 484, 190), (484, 522, 215), (522, 600, 228)]
def house_z(x): return np.select([(x >= a) & (x < b) for a, b, _ in HOUSE_Z], [c for *_, c in HOUSE_Z], 150.)
def tree_z(x): return np.clip(41.4*p.F/np.maximum(800-x, 60), 60, 320)
def place(x, y, kind):
    dx, dy = p.ray(x, y); z = np.full(len(x), FAR_SKY); is_ = lambda *k: np.isin(kind, k)
    z[is_(WATER)] = np.minimum(-(plan.SEA-plan.EYE)/np.maximum(-dy[is_(WATER)], 1e-3), 420); z[is_(HILL)] = 330; z[is_(FARL)] = np.interp(x[is_(FARL)], [604, 660, 700, 750], [235, 255, 275, 285]); z[is_(TREES)] = tree_z(x[is_(TREES)]); z[is_(HOUSES)] = house_z(x[is_(HOUSES)]); z[is_(TOWER)] = 190; z[is_(SHEDS)] = np.where(x[is_(SHEDS)] > 1240, 100, np.where(x[is_(SHEDS)] < 1000, 100, 112)); z[is_(RED)] = 55
    g = is_(GROUND, WALL, LEFTQ, PIER); z[g] = plan.march(dx[g], dy[g], far=420.); q = is_(LEFTQ); z[q] = np.minimum(z[q], tree_z(x[q])-.6); q = is_(GROUND); z[q] = np.minimum(z[q], np.where(x[q] < 1335, 98, 54)); q = is_(PIER); z[q] = np.minimum(z[q], 75)
    q = is_(WALL)                                                      # the parapet: its worn top, or its face towards us
    if q.any():
        a, b = dx[q], dy[q]; lo, hi = np.full(q.sum(), 1.9), np.full(q.sum(), 30.)
        for _ in range(40): m = (lo+hi)/2; h = plan.EYE+b*m <= plan.top(m); hi = np.where(h, m, hi); lo = np.where(h, lo, m)
        zt = hi; d = (a*zt-plan.W0[0])*plan.N[0]+(zt-plan.W0[1])*plan.N[1]; den = a*plan.N[0]+plan.N[1]; zf = (plan.THICK+plan.W0@plan.N)/np.where(np.abs(den) < 1e-3, 1e-3, den); z[q] = np.clip(np.where(d <= plan.THICK, zt, np.where((zf > 0) & (zf < zt), zf, zt)), 2.03, 4.6)
    for k, d in BOATS.items(): z[kind == k] = d
    return z
if not os.path.exists(f"{p.build}/z.npy") or np.load(f"{p.build}/z.npy").shape[0] != len(st) or STAGE == "depth": z = place(x, y, kind); np.save(f"{p.build}/z.npy", z)
z = np.load(f"{p.build}/z.npy")
at = lambda px, py, d: (float((px-800)/p.F*d), float(p.eye+(p.hor-py)/p.F*d), float(d))
PARTS = fig.edma(at); q = kind == EDMA; D = np.stack([dx[q], dy[q], np.ones(q.sum())], 1); L = np.linalg.norm(D, axis=1); t, k = fig.trace(PARTS, np.array([0, p.eye, 0]), D); hit = t < 9; print("Edma: strokes on her", int(hit.sum()), "of", len(hit)); ze = t/L
if (~hit).any():                                                      # cloth beyond the model's outline takes the depth of the nearest stroke that is on it
    from scipy.spatial import cKDTree; X = np.stack([x[q], y[q]], 1); _, j = cKDTree(X[hit]).query(X[~hit], k=4); ze[~hit] = ze[hit][j].mean(1)
z[q] = ze-.012
from scipy.optimize import minimize; from scipy.spatial import cKDTree, ConvexHull                        # the parasol: find the dome whose outline is the painted one
def outline(q): P, _, _ = fig.cap(q); return P, np.stack(p.px(P[:, 0], P[:, 1], P[:, 2]), 1)
pm = np.zeros((p.H, p.W), np.uint8); cv2.fillPoly(pm, [np.array([(1352, 336), (1362, 330), (1400, 331), (1430, 337), (1455, 349), (1484, 372), (1500, 396), (1512, 425), (1520, 455), (1523, 490), (1518, 518), (1484, 500), (1450, 470), (1412, 420), (1380, 385)], np.int32)], 1); pm = pm[300:560, 1300:1600].astype(int)
def miss(q):
    if q[6] < .2 or q[7] < .05 or q[7] > .4: return 9.
    _, u = outline(q); m = np.zeros_like(pm, np.uint8); cv2.fillConvexPoly(m, np.round(u[ConvexHull(u).vertices]-[1300, 300]).astype(np.int32), 1); apex = np.array(p.px(*(np.array(q[:3])+np.array(q[3:6])/np.linalg.norm(q[3:6])*q[7]))); return np.abs(m.astype(int)-pm).sum()/pm.sum()+np.hypot(*(apex-[1484, 368]))/200+1.5*max(0, -q[5]/np.linalg.norm(q[3:6])-.16)+2*abs(q[2]-3.99)
q0 = [*at(1448, 425, 3.98), .66, .70, -.14, .34, .2]; best = min((minimize(miss, np.array(q0)*(1+.06*np.random.default_rng(i).normal(size=8)), method="Nelder-Mead", options=dict(maxiter=700, initial_simplex=None)) for i in range(5)), key=lambda r: r.fun); PAR = [round(float(v), 4) for v in best.x]; ax = np.array(PAR[3:6]); PAR[3:6] = [round(float(v), 4) for v in ax/np.linalg.norm(ax)]; print("parasol", PAR, "misfit", round(best.fun, 3))
CP, CU = outline(PAR); fr = CP[:, 2]; q = kind == PARASOL; dd, jj = cKDTree(CU).query(np.stack([x[q], y[q]], 1), k=6); z[q] = np.where(dd < 9, fr[jj], 9).min(1); z[q & (z > 8)] = PAR[2]; z[q] -= .012
chk = p.small.copy(); [cv2.circle(chk, (int(a), int(b)), 1, (0, 0, 255), -1) for a, b in CU]; gx, gy = np.meshgrid(np.arange(1255, 1600, 3.), np.arange(335, 825, 3.)); gx, gy = gx.ravel(), gy.ravel(); gd = np.stack([(gx-800)/p.F, (p.hor-gy)/p.F, np.ones(len(gx))], 1); gt, gk = fig.trace(PARTS, np.array([0, p.eye, 0]), gd); [cv2.circle(chk, (int(a), int(b)), 1, (int(k*70) % 256, int(k*140) % 256, 255-int(k*40) % 256), -1) for a, b, t, k in zip(gx, gy, gt, gk) if t < 9]; p.save("model.png", np.hstack([chk[300:, 1200:], p.small[300:, 1200:]]))
def clear_of_her(st):                                                   # a stroke of sky that runs in under her hair would carry a dark edge away with it: end it where she begins
    her = cv2.dilate(np.isin(p.cls, (EDMA, PARASOL)).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; st = st.copy(); n = 0
    wall = [cv2.dilate((p.cls == WALL).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))) > 0 for d in (9, 15, 23, 35)]; ends = lambda i: wall[i*7 % 4]        # and her water ends, unevenly, before the dark edge of the parapet
    wet = (kind == WATER) & (y > 540) & (x > 380) & (x < 1420)
    for i in np.where((~np.isin(kind, (EDMA, PARASOL)) & (x > 1200) & (y > 300) & (y < 840)) | wet)[0]:
        t = np.linspace(-.5, .5, 25); c, s_, L_, w_ = np.cos(st[i, 2]), np.sin(st[i, 2]), st[i, 3], st[i, 4]; bad = np.zeros(25, bool)
        for v in (-.45, 0, .45): X, Y = (x[i]+c*t*L_-s_*v*w_).astype(int), (y[i]+s_*t*L_+c*v*w_).astype(int); ok = (X >= 0) & (X < p.W) & (Y >= 0) & (Y < p.H); bad[ok] |= her[Y[ok], X[ok]] | (ends(i)[Y[ok], X[ok]] if wet[i] else False)
        if not bad.any(): continue
        n += 1; runs = np.split(np.arange(25), np.where(np.diff(bad.astype(int)) != 0)[0]+1); run = max((r for r in runs if not bad[r[0]]), key=len, default=[0]); lo, hi = t[run[0]], t[run[-1]]; m = (lo+hi)/2; st[i, 0] += c*m*L_; st[i, 1] += s_*m*L_; st[i, 3] = max((hi-lo)*L_, 1.); st[i, 4] = st[i, 4] if hi-lo > .08 else 1.
    print("strokes ended at her outline or the parapet", n); return st
p.canvas(z, strokes=clear_of_her(st))
if STAGE == "depth": sys.exit()

# ---------- what stands behind things ----------
B = np.isin(p.cls, list(BOATS)); under = {SKY: ["sky_light", "sky_blue", "sky_warm"], WATER: ["water_light", "water_blue", "water_warm"], TREES: ["leaf"], HOUSES: ["white", "warm", "roof"], LEFTQ: ["ochre"], GROUND: ["grass", "earth"], WALL: ["stone", "earth"], PIER: ["ochre", "warm"], SHEDS: ["roof", "warm"], RED: ["brick", "earth"], HILL: ["roof", "leaf"], FARL: ["brick", "warm"], TOWER: ["white"], 0: ["water_warm"]}
def depth_of(x, y, k): return place(np.asarray(x, float), np.asarray(y, float), np.asarray(k, int))
def beyond(kinds, gap):                                                # what hides behind a thing is never laid nearer than the thing itself
    q = np.isin(kind, kinds); tree = cKDTree(np.stack([x[q], y[q]], 1)); zz = z[q]
    def f(a, b, k): _, j = tree.query(np.stack([np.asarray(a, float), np.asarray(b, float)], 1), k=5); return np.maximum(depth_of(a, b, k), zz[j].max(1)+gap)
    return f
p.behind(B, beyond(list(BOATS), 1.5), groups=under)
p.behind((p.cls == EDMA) | (p.cls == PARASOL), beyond([EDMA, PARASOL], .12), groups=under)
roofs = np.isin(p.cls, (TREES, HOUSES, TOWER, SHEDS, RED, FARL)); roofs[476:] = False; p.behind(roofs, depth_of, kinds=np.full_like(p.cls, SKY), groups=under, size=1.7)

def tuck():                                                            # from the painter's place not one of these may show: shorten it, push it back, or leave it out
    D = np.full((p.H, p.W), 1e4, np.float32); w = st[:, 4]
    for i in np.argsort(-z): c, s_ = np.cos(st[i, 2]), np.sin(st[i, 2]); u, v = np.array([c, s_])*st[i, 3]*.5, np.array([-s_, c])*w[i]*.5; o = np.array([x[i], y[i]]); cv2.fillConvexPoly(D, np.round(np.stack([o-u-v, o+u-v, o+u+v, o-u+v])*8).astype(np.int32), float(z[i]), shift=3)
    out, n = [], [0, 0, 0]
    for r in p.hid["rows"]:
        for k in (1, .7, .45):
            t = np.linspace(-.52, .52, 9)*r[3]*k; g = np.array([-.17, 0, .17])*r[3]*k; X = r[0]+np.cos(r[2])*t[:, None]-np.sin(r[2])*g; Y = r[1]+np.sin(r[2])*t[:, None]+np.cos(r[2])*g; ok = (X >= 0) & (X < p.W) & (Y >= 0) & (Y < p.H); d = D[Y[ok].astype(int), X[ok].astype(int)]; far = d[d < 9e3].max() if (d < 9e3).any() else 0
            if far*1.004 < r[4]: break
        else:
            if far > 1.35*r[4]: n[2] += 1; continue
            r[4] = round(float(far)*1.01, 2); n[1] += 1
        if k < 1: r[3] = round(r[3]*k, 1); n[0] += 1
        out.append(r)
    p.hid["rows"] = out; print("tucked away behind: shortened, pushed back, left out", n, "of", len(out)+n[2])
tuck()

# ---------- the stroke library ----------
full = p.full; clean = cv2.morphologyEx(full, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))); wt = np.clip((cv2.cvtColor(cv2.GaussianBlur(full, (0, 0), 6), cv2.COLOR_BGR2GRAY).astype(np.float32)-90)/60, 0, 1)[..., None]*.8; p.full = (full*(1-wt)+clean*wt).astype(np.uint8)      # cracks in the varnish and the holes of the weave stay in the painting, out of the reused strokes
c = p.candidates(n=110000, min_len=30, max_len=190, max_wid=26, aspect=(2.4, 10), coherence=.25, thr=11.); k, L, a, b, cx, cy = c["kind"], c["L"], c["a"], c["b"], c["x"], c["y"]; is_ = lambda *v: np.isin(k, v); flat = (c["ang"] < 35) | (c["ang"] > 145)
lv, wv, th_ = c["len"], c["wid"], np.radians(-c["ang"]); clear = np.ones(len(k), bool); lum0 = cv2.cvtColor(p.small, cv2.COLOR_BGR2GRAY)          # no scrap of mast or roof in a stroke of sky or water
for t in np.linspace(-.6, .6, 9):
    for v in (-.9, -.45, 0, .45, .9): X, Y = np.clip(cx+np.cos(th_)*t*lv-np.sin(th_)*v*wv, 0, p.W-1).astype(int), np.clip(cy+np.sin(th_)*t*lv+np.cos(th_)*v*wv, 0, p.H-1).astype(int); clear &= (p.cls[Y, X] == k) & (lum0[Y, X] > lum0[cy.astype(int).clip(0, p.H-1), cx.astype(int).clip(0, p.W-1)].astype(float)*.86)
SKY_ = is_(SKY) & clear & flat; WATER_ = is_(WATER) & clear & flat; print("clean strokes of sky and water", SKY_.sum(), WATER_.sum())
p.library({"sky_light": (SKY_ & (L > 84), 36), "sky_blue": (SKY_ & (b < 6) & (cy < 420), 40), "sky_warm": (SKY_ & (b > 8) & (L < 86), 30),
  "water_light": (WATER_ & (L > 78), 32), "water_blue": (WATER_ & (b < 4), 32), "water_warm": (is_(WATER) & (L < 72) & (b > 6), 26),
  "grass": (is_(GROUND) & clear & (cy > 500) & (cx > 1150) & (b > 26) & (a < 6), 34), "earth": (is_(GROUND, WALL) & (L < 58) & (b > 12), 30), "stone": (is_(WALL) & (b < 20), 30), "ochre": (is_(LEFTQ, PIER) & (L > 55), 36),
  "leaf": (is_(TREES) & (L < 42), 30), "white": (is_(EDMA, HOUSES) & (L > 78), 34), "dress": (is_(EDMA) & (L > 66), 30), "warm": (is_(PARASOL, PIER, HOUSES, SHEDS) & (a > 1) & (L > 58), 24), "roof": (is_(HOUSES, SHEDS, HILL, RED) & (L < 58) & (b < 10), 24), "brick": (is_(RED, FARL, SHEDS, HOUSES) & (a > 9), 16), "dark": ((L < 34) & (b < 16), 22)}, cols=8, calm=("sky", "water", "grass", "earth"))
p.full = full
if STAGE == "library": sys.exit()

# ---------- sky ----------
p.sky(tone=((-6, .62), (6, .60), (18, .58), (40, .50), (90, .46)), wobble=((-6, .10), (8, .22), (30, .27), (90, .22)), scale=1.25, hold=60, angle=lambda az, el: .30*np.sin(az*3+el*5)*np.cos(el*2.3)+.16*np.sin(az*7-el*9+1))

# ---------- figures ----------
def lay(parts, per, L, colour, seed=3):
    P, N, K = fig.skin_points(parts, per, seed); rng = np.random.default_rng(seed); names = [parts[i][0] for i in K]; out = []
    for v, n, name in zip(P, N, names): r = colour(name, v, n, rng); down = np.array(r[2] if len(r) > 2 and r[2] is not None else (0, -1, 0), float); d = down-n*(down@n); d = d/np.linalg.norm(d) if np.linalg.norm(d) > .15 else np.cross(n, [0, 0, 1.]); ll = (L[name] if name in L else L["*"])*rng.uniform(.7, 1.35); out.append([*[round(float(q), 3) for q in v], *[round(float(q), 2) for q in n], *[round(float(q), 2) for q in d], round(float(ll), 3), *[int(np.clip(q, 0, 255)) for q in r[0]], r[1], int(name in ("arm", "palm"))])
    return out
SUN = np.array([-.45, .62, -.64]); SUN = SUN/np.linalg.norm(SUN); soft = cv2.GaussianBlur(p.small, (0, 0), 2.5)[..., ::-1]; own = p.cls == EDMA; own = cv2.erode(own.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
BASE = dict(face=(168, 118, 88), skin=(186, 140, 108), hair=(52, 40, 34), shawl=(196, 198, 206), dress=(214, 208, 204), sleeve=(210, 186, 178), cuff=(236, 224, 204), hand=(170, 112, 70), skirt=(226, 220, 206), flounce=(232, 226, 210), shoe=(40, 34, 32))
GROUPS = dict(face="warm", skin="warm", hair="dark", shawl="dress", dress="dress", sleeve="dress", cuff="white", hand="warm", skirt="dress", flounce="white", shoe="dark")
def edma_colour(name, v, n, rng):
    if name == "face" and (lambda x, y: y < 399-.0045*(x-1352)**2)(*p.px(v[0], v[1], v[2])): name = "hair"        # her brow is under her hair
    s = np.clip(n@SUN, 0, 1); c = np.array(BASE[name], float)*(.80+.30*s+.05*n[1]); c = c+np.array([-6, 0, 14])*(1-s)*(.8 if name in ("shawl", "skirt", "flounce", "dress") else .2)
    if name in ("shawl", "flounce") and rng.random() < (.10 if name == "shawl" else .14)*(1 if name == "shawl" else v[1] < .25): c = np.array([122, 112, 158.])        # the violet dots of her shawl and hem
    px, py = p.px(v[0], v[1], v[2]); i, j = int(py), int(px); view = np.array([0, 1, 0])-v; view /= np.linalg.norm(view)
    if 0 <= i < p.H and 0 <= j < p.W and own[i, j] and n@view > .15 and fig.trace(PARTS, np.array([0., 1, 0]), -view[None])[0][0] > np.linalg.norm(v-[0, 1, 0])-.03: c = (lambda own: own if name not in ("face", "skin", "hair") else own*.55+c*.45 if (n@view > .5 and abs(own.mean()-c.mean()) < (22 if name == "hair" else 55)) else c)(soft[i, j].astype(float))       # where the painter saw it, her own colour
    d = None if name not in ("skirt", "flounce") else (v[0]-1.55, -1.1, v[2]-3.9)
    return c, GROUPS[name], d
edma = lay(PARTS, {"*": 900, "face": 2600, "hair": 1700, "hand": 3200, "skin": 2600, "skirt": 520, "flounce": 560, "shoe": 3000, "cuff": 1500, "sleeve": 1100}, {"*": .085, "face": .045, "hand": .035, "skin": .045, "hair": .07, "skirt": .15, "flounce": .11, "cuff": .06, "sleeve": .075, "shoe": .05}, edma_colour)
def features(rows):
    """Edma's face, dab by dab, where the picture has it: lowered eyes, a light down the nose, the ribbon at her throat, the white flower in her hair. Placed through the picture, so that it is right from the front and still a face from beside her."""
    rng = np.random.default_rng(9)
    def dab(x, y, ang, L, rgb, group, lift=.004, W=0):
        dx, dy = p.ray(np.float64(x), np.float64(y)); d = np.array([[float(dx), float(dy), 1.]]); t, _ = fig.trace(PARTS, np.array([0, p.eye, 0]), d); P = np.array([0, p.eye, 0])+d[0]/np.linalg.norm(d)*t[0]
        if t[0] > 8: return
        n = fig.normal(PARTS, P[None])[0]; e = np.array([np.cos(ang), np.sin(ang), 0.]); e = e-n*(e@n); e /= np.linalg.norm(e); P = P+n*lift; rows.append([*(round(float(v), 3) for v in P), *(round(float(v), 2) for v in n), *(round(float(v), 2) for v in e), L, *(int(np.clip(v, 0, 255)) for v in rgb), group, 0, W])
    for i in range(90):                                                                          # skin
        a, q = rng.random()*6.283, np.sqrt(rng.random()); x, y = 1350+26*q*np.cos(a), 417+19*q*np.sin(a); c = np.array([196, 150, 120.])*(1.04-.008*max(0, 1346-x)-.006*max(0, 412-y))*(.95+.10*rng.random()); dab(x, y, 1.3+.9*(rng.random()-.5), .046, c, "dress", .003, .024)
    for x in np.linspace(1322, 1384, 16): dab(x, 397-.0045*(x-1352)**2+rng.normal()*1.5, -.35+.5*(x-1322)/62+rng.normal()*.12, .055, np.array([52, 40, 36])*(.85+.4*rng.random()), "dark", .007, .016)       # the edge of her hair
    for x, y, a, L, c, g in [(1337, 405, .1, .034, (92, 62, 50), "dark"), (1358, 403, -.12, .040, (92, 62, 50), "dark"), (1338, 412, -.1, .026, (62, 42, 44), "dark"), (1358, 411, .1, .032, (62, 42, 44), "dark"), (1358, 407, .05, .030, (164, 110, 100), "warm"), (1337, 408, 0, .024, (156, 106, 96), "warm"),
        (1346, 413, 1.75, .040, (214, 162, 126), "warm"), (1347, 422, 1.7, .026, (222, 172, 136), "warm"), (1349, 427, .1, .020, (124, 78, 62), "warm"), (1352, 433, .05, .028, (156, 78, 70), "brick"), (1353, 436, .05, .022, (190, 126, 106), "warm"), (1368, 420, 1.2, .040, (208, 146, 116), "warm"), (1364, 426, .9, .036, (206, 148, 118), "warm"),
        (1348, 447, -.2, .05, (128, 116, 176), "dress"), (1360, 448, .1, .05, (118, 106, 168), "dress"), (1373, 443, .45, .05, (132, 120, 180), "dress"), (1362, 451, 1.5, .026, (206, 160, 76), "ochre"), (1341, 454, -1.0, .06, (120, 108, 164), "dress"), (1352, 470, -.9, .06, (116, 104, 158), "dress"),
        (1322, 361, .5, .034, (246, 240, 228), "white"), (1326, 366, 1.3, .034, (250, 244, 232), "white"), (1323, 370, -.3, .030, (240, 232, 218), "white"), (1329, 361, .1, .026, (236, 228, 214), "white")]: dab(x, y, a, L, c, g, .009, .019 if g == "white" else .010 if L < .035 else .014)
features(edma)
DRESS = np.array([58, 62, 80.])
def berthe_colour(name, v, n, rng):
    s = np.clip(n@SUN, 0, 1); base = dict(face=(196, 146, 116), skin=(200, 152, 122), hair=(56, 42, 34), hat=(214, 186, 128), collar=(232, 228, 220), dress=DRESS, arm=DRESS, palm=(200, 150, 118), skirt=DRESS*1.05, hand=(200, 150, 118))[name]; c = np.array(base, float)*(.62+.62*s+.10*n[1]); g = dict(face="warm", skin="warm", hair="dark", hat="ochre", collar="white", dress="dark", arm="dark", palm="warm", skirt="dark", hand="warm")[name]
    if name == "hat" and abs(v[1]-1.125) < .012 and np.hypot(v[0], v[2]+.075) < .11: c, g = np.array([48, 52, 84.]), "dark"        # ribbon
    return c, g, (v[0]*.8, -1, (v[2]+.05)*.8) if name == "skirt" else None
bert = lay(fig.berthe(), {"*": 900, "face": 2600, "hand": 3200, "skin": 2400, "hat": 1500, "skirt": 480, "collar": 1800, "hair": 1500}, {"*": .09, "face": .045, "hand": .035, "skin": .045, "hat": .06, "skirt": .15, "collar": .05, "hair": .06}, berthe_colour, 5)
def walk_colour(name, v, n, rng):
    s = np.clip(n@SUN, 0, 1); base, g = dict(face=((190, 140, 112), "warm"), cap=((238, 234, 224), "white"), collar=((228, 224, 216), "white"), dress=((66, 64, 76), "dark"), skirt=((60, 58, 70), "dark"), apron=((150, 156, 172), "dress"))[name]; return np.array(base, float)*(.66+.55*s), g, None
walk = lay(fig.walker(), {"*": 210, "face": 700, "cap": 700}, {"*": .19, "face": .09, "cap": .09, "skirt": .30, "apron": .2}, walk_colour, 7)
print("strokes on Edma", len(edma), "Berthe", len(bert), "a walker", len(walk))
px = lambda x, y, r=6: [int(v) for v in np.median(p.small[y-r:y+r, x-r:x+r].reshape(-1, 3), 0)[::-1]]
p.export(quality=80, atlas_quality=80, scene=dict(parasol=PAR, water=plan.WATER, land=plan.LAND, edma=edma, berthe=bert, walker=walk, houseZ=HOUSE_Z))
