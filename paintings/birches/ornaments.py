"""Klimt's own ornaments, cut out of two later works: the seventh and eighth working drawings for the Stoclet Frieze (1910-11) and The Kiss (1907-08).
Small ones join the stroke library, where they take the place of leaves; big ones go on their own sheet, orn.webp."""
from paint import *
STO, KIS = [cv2.imread(f"{ROOT}/paintings/birches/source/{n}.jpg") for n in ("stoclet4", "kiss")]; BASE = {"s": (STO, STO.shape[1]/791), "k": (KIS, KIS.shape[1]/1467)}
def piece(src, box, how, size=None, grow=0):
    """box: x0, y0, x1, y1 in small-copy pixels. how: 'o' an ellipse, 'r' the whole box, 'c' whatever differs from the paper round it, 'g' found by GrabCut, or a polygon."""
    im, k = BASE[src]; x0, y0, x1, y1 = box; pc = im[int(y0*k):int(y1*k), int(x0*k):int(x1*k)]; f = 1 if size is None else min(1, size[0]/pc.shape[1], size[1]/pc.shape[0]); pc = cv2.resize(pc, None, fx=f, fy=f, interpolation=cv2.INTER_AREA); h, w = pc.shape[:2]; m = np.zeros((h, w), np.uint8)
    if how == "o": cv2.ellipse(m, (w//2, h//2), (int(w*.49), int(h*.49)), 0, 0, 360, 1, -1)
    elif how == "r": m[max(1, h//40):-max(1, h//40), max(1, w//40):-max(1, w//40)] = 1
    elif how == "c":
        l = lab_of(cv2.GaussianBlur(pc, (0, 0), 1.5)); rim = np.vstack([l[:, 0], l[:, -1], l[0]]); paper = np.median(rim[rim[:, 0] > np.percentile(rim[:, 0], 40)], axis=0); m = (np.linalg.norm(l-paper, axis=2) > 15).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    elif how == "g":
        g = np.full((h, w), cv2.GC_PR_BGD, np.uint8); cv2.ellipse(g, (w//2, h//2), (int(w*.44), int(h*.44)), 0, 0, 360, cv2.GC_PR_FGD, -1); cv2.ellipse(g, (w//2, h//2), (int(w*.2), int(h*.2)), 0, 0, 360, cv2.GC_FGD, -1); b = max(2, w//25); g[:b] = g[-b:] = g[:, :b] = g[:, -b:] = cv2.GC_BGD; cv2.setRNGSeed(1); cv2.grabCut(pc, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK); m = np.isin(g, (1, 3)).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    elif how in ("purple", "blue", "star", "bird"):              # by colour: whatever is not gold, green or bare paper
        l = lab_of(cv2.GaussianBlur(pc, (0, 0), 1.2)); A, B, L = l[..., 1], l[..., 2], l[..., 0]; m = {"purple": (A > 10) & (B < 2), "blue": B < -9, "star": (A > 9) & (B < 14) | (B < 3) & (A > -5) | (L > 76) & (B < 12), "bird": (B < 11) & ((L < 45) | (L > 80)) | (A > 25)}[how].astype(np.uint8); q = 2*max(2, h//(60 if how == "bird" else 30))+1; el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); m = cv2.copyMakeBorder(m, 40, 40, 40, 40, cv2.BORDER_CONSTANT); m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, el(5)), cv2.MORPH_CLOSE, el(q)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, el(max(5, w//14)))[40:-40, 40:-40]
    elif how == "dome":
        t = np.linspace(np.pi, 0, 40); s = h*.44; cv2.fillPoly(m, [np.round(np.vstack([[0, h-2], np.c_[w/2-1+np.cos(t+0)*(w/2-1), s-np.sin(t)*(s-1)], [w-1, h-2]])).astype(np.int32)], 1)
    else: cv2.fillPoly(m, [np.round((np.array(how, float)-[x0, y0])*k*f).astype(np.int32)], 1)
    if isinstance(how, str) and how not in ("o", "r", "dome"):
        n, lb, st, _ = cv2.connectedComponentsWithStats(m); m = (lb == 1+np.argmax(st[1:, 4])).astype(np.uint8); c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); cv2.drawContours(m, c, -1, 1, -1)
    er = cv2.erode(m, np.ones((3, 3), np.uint8)); _, lb = cv2.distanceTransformWithLabels(1-er, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(er > 0); lut = np.zeros((lb.max()+1, 3), np.uint8); lut[lb[ys, xs]] = pc[ys, xs]; rgb = np.where(er[..., None] > 0, pc, lut[lb]); return np.dstack([rgb, enc(cv2.GaussianBlur(m.astype(np.float32), (0, 0), .8))])

T = lambda k, ox, oy, *b: [("s", tuple(round(v/k+o, 2) for v, o in zip(q, (ox, oy, ox, oy)))) for q in b]           # boxes read off three enlargements of the drawing
TREE = lambda *b: T(2.375, 230, 640, *b); TOP = lambda *b: T(2.439, 240, 0, *b); MEAD = lambda *b: T(2.0228, 0, 1260, *b); how = lambda l, h: [(*q, h) for q in l]
def tri(*p): p = np.array(p, float); return ("s", (p[:, 0].min()-1, p[:, 1].min()-1, p[:, 0].max()+1, p[:, 1].max()+1), [tuple(q) for q in p])
tt = lambda *p: tri(*[(x/2.375+230, y/2.375+640) for x, y in p])
RINGS = how(TREE((609,380,682,455),(687,375,730,428),(3,902,82,1008),(406,1296,517,1378),(303,1308,386,1364)), "o")+how(TOP((803,882,862,930),(822,945,876,993),(838,1060,898,1120),(508,1482,597,1551),(290,803,336,851)), "o")
STARS = how(MEAD((271,33,350,112),(387,17,469,97),(981,395,1064,477),(1431,368,1518,452)), "star"); DISCS = how(MEAD((138,118,191,168),(200,126,256,173),(445,148,522,221),(524,134,592,201),(412,290,476,346),(998,216,1080,293),(752,420,811,474),(1370,73,1420,120),(1527,83,1569,119),(608,134,649,172),(1155,350,1232,423),(1239,368,1311,439),(1131,24,1176,65),(1189,29,1237,69)), "o")
BELLS = how(MEAD((84,113,142,197),(21,154,92,244),(163,178,239,267),(246,162,322,252),(322,122,396,207),(60,236,139,333),(223,274,297,369),(321,295,373,381)), "blue"); PURPLE = [("k", b, "purple") for b in [(438,1301,492,1358),(500,1424,563,1485),(540,1355,586,1408),(643,1281,692,1333),(218,1350,258,1403)]]
SMALL = {
 "rect": [("k", b, "r") for b in [(592,522,607,583),(624,540,646,571),(447,601,469,634),(518,606,538,618),(505,616,518,687),(645,654,662,694),(660,734,675,776),(633,777,648,793),(483,777,496,832),(457,801,472,836),(462,838,475,881),(673,695,686,729),(656,532,672,564),(446,636,462,674),(620,616,640,654),(610,696,620,730),(480,601,494,634)]]+[("k", (562,524,592,574), [(563,526),(585,526),(591,573),(566,558)])],
 "eye": [("k", b, "o") for b in [(547,627,562,640),(547,641,562,655),(575,652,590,665),(575,667,590,680),(604,623,618,634),(604,637,618,650),(444,778,458,793),(904,468,939,498),(1014,668,1045,696),(985,597,1009,615)]]+RINGS[:8]+[("s", (339,1374,369,1402), "o"), ("s", (339,1413,369,1441), "o")],
 "tri": [tt((405,618),(495,640),(432,702)), tt((490,677),(585,684),(535,738)), tt((300,732),(398,730),(345,800)), tt((480,578),(563,580),(520,630)), tri((65,1111),(86.5,1111),(76,1132)), tri((90,1110),(114,1109),(101,1133)), tri((116,1109),(141,1109),(129,1133))],
 "swirl": [("k", b, "o") for b in [(430,527,462,560),(463,527,494,560),(495,524,528,558),(520,556,560,592),(444,556,478,592),(576,581,606,610),(508,690,558,730),(530,763,568,800),(546,796,610,850),(892,516,932,558),(884,606,922,636),(958,634,998,672)]],
 "bloom": [("k", b, "o") for b in [(802,539,844,573),(769,525,804,549),(855,513,885,539),(844,553,874,585),(775,564,806,585),(812,506,849,525),(793,487,822,509),(731,643,767,671),(722,673,752,693),(766,688,792,710),(779,421,810,443),(728,405,760,424)]]+PURPLE+DISCS[:8]+STARS[:2],
}
def leafgold(p, n=26, seed=4):
    """Leaves of gold: his own painted leaves, cut out of the painted gold of the tree."""
    rng = np.random.default_rng(seed); a, c = p.atlas["ranges"]["gold"]; out = []; im, k = BASE["s"]; spots = [(700,1290,785,1470),(560,1300,690,1420),(350,1240,410,1370),(330,860,450,1050),(20,1285,130,1312)]
    for i in rng.choice(c, min(n, c), replace=False):
        x, y, w, h = [int(v) for v in p.atlas["strokes"][a+int(i)][:4]]; al = p.atlas_img[y:y+h, x:x+w, 3]; best = None
        for _ in range(60):
            s = spots[rng.integers(len(spots))]; W, H = w*1.1, h*1.1; X, Y = rng.uniform(s[0]*k, s[2]*k-W), rng.uniform(s[1]*k, max(s[3]*k-H, s[1]*k+1)); pc = cv2.resize(im[int(Y):int(Y+H), int(X):int(X+W)], (w, h), interpolation=cv2.INTER_AREA); l = lab_of(pc).reshape(-1, 3); q = l[:, 2].mean()-2*l.std(0).sum()*.25+l[:, 0].mean()*.4-3*abs(l[:, 1].mean())
            if best is None or q > best[0]: best = (q, pc)
        out.append(np.dstack([best[1], al]))
    return out
def append(p, cell=(144, 64), cols=16):
    """Put the small ornaments behind the painting's own strokes in the library."""
    CW, CH = cell; at = len(p.atlas["strokes"]); groups = {"leafgold": leafgold(p), **{n: [piece(s, b, how, (CW, CH)) for s, b, how in l] for n, l in SMALL.items()}}; total = at+sum(len(g) for g in groups.values()); assert total <= 512, total
    rows = -(-total//cols); im = np.zeros((rows*CH, cols*CW, 4), np.uint8); im[:p.atlas_img.shape[0]] = p.atlas_img[:rows*CH]; info, ranges = list(p.atlas["strokes"]), dict(p.atlas["ranges"])
    for n, g in groups.items():
        ranges[n] = [at, len(g)]
        for q in g:
            h, w = q.shape[:2]; r, c = divmod(at, cols); x, y = c*CW, r*CH; im[y:y+CH, x:x+CW, :3] = cv2.copyMakeBorder(q[..., :3], 0, CH-h, 0, CW-w, cv2.BORDER_REPLICATE); im[y:y+CH, x:x+CW, 3] = 0; im[y:y+h, x:x+w, 3] = q[..., 3]; info.append([x, y, w, h, *[round(float(v), 1) for v in q[..., :3][q[..., 3] > 128].mean(0)[::-1]], w, h]); at += 1
    p.atlas_img, p.atlas = im, dict(size=[cols*CW, rows*CH], ranges=ranges, strokes=info); al = im[..., 3:]/255.; cv2.imwrite(f"{p.build}/library.png", cv2.resize((128*(1-al)+im[..., :3]*al).astype(np.uint8), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)); print("library with ornaments", total)
EYES = how(TOP((32,22,217,153),(768,436,952,570),(546,1160,729,1293),(10,1472,192,1606)), "dome")
LARGE = [*[(f"eye{i}", *q, 1.) for i, q in enumerate(EYES)], ("bird", "s", (592,660,660,896), "bird", .62), ("rowa", "s", (46,1100,200,1142), [(47,1113),(54,1106),(64,1109),(140,1107),(194,1110),(188,1131),(197,1134),(194,1139),(60,1141),(50,1130)], 1.), ("rowb", "s", (138,404,272,440), [(139,417),(146,409),(156,412),(270,414),(262,432),(268,437),(160,438),(142,430)], 1.),
 *[(f"{n}{i}", *q, 1.) for n, l in (("bell", BELLS), ("star", STARS), ("disc", DISCS), ("ring", RINGS), ("pur", PURPLE)) for i, q in enumerate(l)]]
def sheet(sprites, SW=2048):
    """Pack the big ones, and what was lifted from the painting. Returns the picture and {name: [u0, v0, u1, v1, width / height]}."""
    q = {n: piece(s, b, how) if f == 1 else (lambda a: cv2.resize(a, None, fx=f, fy=f, interpolation=cv2.INTER_AREA))(piece(s, b, how)) for n, s, b, how, f in LARGE}; q.update(sprites); order = sorted(q, key=lambda n: -q[n].shape[0]); x = y = row = 0; pos = {}
    for n in order:
        h, w = q[n].shape[:2]
        if x+w+6 > SW: x, y, row = 0, y+row, 0
        pos[n] = (x+3, y+3); x += w+6; row = max(row, h+6)
    SH = -(-(y+row)//4)*4; im = np.zeros((SH, SW, 4), np.uint8)
    for n in order: (x, y), (h, w) = pos[n], q[n].shape[:2]; im[y:y+h, x:x+w] = q[n]
    return im, {n: [round(v, 6) for v in (pos[n][0]/SW, pos[n][1]/SH, (pos[n][0]+q[n].shape[1])/SW, (pos[n][1]+q[n].shape[0])/SH, q[n].shape[1]/q[n].shape[0])] for n in order}
if __name__ == "__main__":
    im, uv = sheet({}); al = im[..., 3:]/255.; cv2.imwrite(f"{ROOT}/paintings/birches/build/orn_view.png", (np.array([200, 60, 200])*(1-al)+im[..., :3]*al).astype(np.uint8)); print(im.shape)
    sm = [piece(s, b, how, (144, 64)) for l in SMALL.values() for s, b, how in l]; v = np.full((-(-len(sm)//14)*70, 14*150, 3), (200, 60, 200), np.uint8)
    for i, q in enumerate(sm): r, c = divmod(i, 14); h, w = q.shape[:2]; a = q[..., 3:]/255.; s = v[r*70:r*70+h, c*150:c*150+w]; s[:] = s*(1-a)+q[..., :3]*a
    cv2.imwrite(f"{ROOT}/paintings/birches/build/orn_small.png", v)
