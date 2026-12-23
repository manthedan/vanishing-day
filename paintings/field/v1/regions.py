"""Step 2: lift the crows off the painting, paint over the holes, and label what each part of the canvas shows.

All hand-placed coordinates are in a 1600-pixel-wide copy of the cropped painting.
"""
import cv2, os, json, numpy as np
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = f"{root}/build"
im = cv2.imread(f"{B}/p4096.png"); H, W = im.shape[:2]; K = W/1600

CROWS = [  # x0,y0,x1,y1
 (365,203,480,259),(553,248,590,274),(665,250,768,287),(790,280,863,318),(573,303,663,343),(429,361,564,399),(702,335,803,370),
 (943,271,1026,299),(981,295,1050,317),(1034,273,1097,300),(1018,234,1080,267),(1039,207,1100,231),(1099,214,1126,230),(1118,190,1200,218),
 (1108,241,1129,258),(1127,248,1170,265),(1171,232,1214,262),(1147,279,1208,304),(1222,266,1266,289),(1257,243,1300,263),(1257,284,1295,304),
 (1294,269,1322,288),(1255,202,1355,242),(1247,163,1317,187),(1330,184,1366,201),(1362,163,1404,181),(1338,134,1369,154),(1391,131,1431,151),
 (1425,142,1461,160),(1409,161,1444,182),(1454,176,1486,196),(1465,55,1535,75),(1466,95,1496,111),(1474,112,1501,126),(1547,99,1571,114),
 (1549,117,1578,134),(1502,122,1534,138),(1479,148,1500,168),(1506,141,1534,154),(1505,168,1536,185),(1145,325,1230,354),(1047,366,1163,404)]

mx = im.max(2).astype(np.float32)
crow = np.zeros((H, W), np.uint8); birds = []
for (x0, y0, x1, y1) in CROWS:
    a, b, c, d = [int(round(v*K)) for v in (x0, y0, x1, y1)]
    reg = cv2.GaussianBlur(mx[b:d, a:c], (0, 0), 1.2)
    ring = np.concatenate([reg[:3].ravel(), reg[-3:].ravel(), reg[:, :3].ravel(), reg[:, -3:].ravel()])
    thr = min(96, .62*np.median(ring))
    m = (reg < thr).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(2, (7, 7)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros_like(m)
    if n > 1:
        big = st[1:, 4].max()
        for i in range(1, n):
            if st[i, 4] > max(60, .06*big): keep[lab == i] = 1
    crow[b:d, a:c] |= keep
    birds.append((a, b, c, d))

# Crow sprites: soft-edged cutouts, one per box, packed in rows.
soft = cv2.GaussianBlur(cv2.dilate(crow, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.3)
SW = 1024; x = y = rowh = 0; place = []
for (a, b, c, d) in birds:
    w, h = c-a+4, d-b+4
    if x+w > SW: x, y, rowh = 0, y+rowh, 0
    place.append((x, y)); x += w; rowh = max(rowh, h)
SH = int(np.ceil((y+rowh)/4)*4)
sheet = np.zeros((SH, SW, 4), np.uint8); meta = []
dark = cv2.inpaint(im, (1-crow)*0, 3, cv2.INPAINT_TELEA) if False else im
for (a, b, c, d), (px, py) in zip(birds, place):
    pc = im[b:d, a:c].copy(); pm = crow[b:d, a:c]
    # push the bird's own black out past its edge, so no sky-blue fringe shows when it flies elsewhere
    core = cv2.erode(pm, np.ones((3, 3), np.uint8))
    if core.sum() < 20: core = pm
    dist, lab = cv2.distanceTransformWithLabels((1-core).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(core > 0); lut = np.zeros((lab.max()+1, 3), np.uint8); lut[lab[ys, xs]] = pc[ys, xs]
    filled = lut[lab]; filled[core > 0] = pc[core > 0]
    sheet[py+2:py+2+d-b, px+2:px+2+c-a, :3] = filled
    sheet[py+2:py+2+d-b, px+2:px+2+c-a, 3] = np.clip(soft[b:d, a:c]*255, 0, 255)
    meta.append([a/W, b/H, c/W, d/H, (px+2)/SW, (py+2)/SH, (px+2+c-a)/SW, (py+2+d-b)/SH])
cv2.imwrite(f"{B}/crows.png", sheet); json.dump(meta, open(f"{B}/crows.json", "w"))

# Fill each hole with real paint copied from the best-matching spot nearby.
clean = im.copy()
hole = cv2.dilate(crow, cv2.getStructuringElement(2, (15, 15)))
rng = np.random.default_rng(3)
for (a, b, c, d) in birds:
    p = 14; a0, b0, c0, d0 = max(a-p, 0), max(b-p, 0), min(c+p, W), min(d+p, H)
    hm = hole[b0:d0, a0:c0]; ring = (cv2.dilate(hm, np.ones((25, 25), np.uint8)) - hm) > 0
    src = cv2.GaussianBlur(clean, (0, 0), 2) if False else clean
    best = (1e18, 0, 0); tgt = clean[b0:d0, a0:c0].astype(np.float32)
    for _ in range(1500):
        dx = int(rng.normal(0, 260)); dy = int(rng.normal(0, 46))
        if a0+dx < 0 or c0+dx > W or b0+dy < 0 or d0+dy > H: continue
        if (hole[b0+dy:d0+dy, a0+dx:c0+dx] & hm).any(): continue
        e = np.abs(clean[b0+dy:d0+dy:3, a0+dx:c0+dx:3].astype(np.float32) - tgt[::3, ::3])[ring[::3, ::3]].mean() + .01*abs(dy)
        if e < best[0]: best = (e, dx, dy)
    e, dx, dy = best
    al = cv2.GaussianBlur(hm.astype(np.float32), (0, 0), 3)[..., None]; al = np.clip(al*1.6, 0, 1)
    al[crow[b0:d0, a0:c0] > 0] = 1
    clean[b0:d0, a0:c0] = (tgt*(1-al) + clean[b0+dy:d0+dy, a0+dx:c0+dx]*al).astype(np.uint8)
    hole[b0:d0, a0:c0] &= ~hm if False else (1-hm)
cv2.imwrite(f"{B}/clean4096.png", clean)
c16 = cv2.resize(clean, (1600, round(H/K)), interpolation=cv2.INTER_AREA); cv2.imwrite(f"{B}/clean1600.png", c16)

# What is where. 1 sky, 2 wheat, 3 path, 4 grass on the ground, 5 bank of blue-green bushes
h, w = c16.shape[:2]
lab = cv2.cvtColor(cv2.GaussianBlur(c16, (0, 0), 2.2), cv2.COLOR_BGR2LAB).astype(np.float32)
blue = ((lab[..., 2]-128) < 6).astype(np.uint8); blue[400:] = 0; blue[:255] = 1
n, l, st, _ = cv2.connectedComponentsWithStats(blue); sky = (l == l[5, 800]).astype(np.uint8)
sky = 1-cv2.morphologyEx(1-sky, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
cls = np.where(sky > 0, 1, 2).astype(np.uint8)
def poly(v, pts): cv2.fillPoly(cls, [np.array(pts, np.int32)], v)
poly(5, [(0,372),(70,392),(98,430),(150,448),(238,452),(292,470),(345,535),(358,600),(352,676),(310,690),(210,622),(186,580),(122,548),(100,490),(50,455),(12,436),(0,430)])
poly(4, [(0,425),(16,436),(42,480),(52,560),(70,640),(104,720),(114,759),(0,759)])
poly(3, [(13,436),(50,453),(100,488),(121,546),(184,576),(202,620),(250,646),(316,690),(358,662),(453,646),(500,612),(605,562),(700,532),(779,483),(815,452),(812,428),(804,398),(862,388),(905,382),
         (914,398),(956,425),(1003,443),(1040,455),(1052,483),(1046,520),(1044,575),(1012,572),(982,625),(956,667),(951,759),(114,759),(104,720),(70,640),(52,560),(42,480)])
poly(3, [(1040,759),(1048,722),(1148,698),(1201,656),(1254,642),(1306,614),(1375,604),(1464,593),(1517,567),(1600,552),(1600,759)])
cv2.imwrite(f"{B}/cls.png", cls)
col = np.array([[0,0,0],[255,120,40],[40,220,240],[60,60,220],[60,200,60],[200,200,60]], np.uint8)[cls]
v = cv2.addWeighted(c16, .55, col, .45, 0)
cv2.imwrite(f"{B}/dbg_cls.png", np.vstack([v, c16]))
print("birds", len(birds), "sheet", sheet.shape)
chk = np.full((SH, SW, 3), (180, 180, 180), np.float32); al = sheet[..., 3:]/255.
cv2.imwrite(f"{B}/dbg_crows.png", (chk*(1-al)+sheet[..., :3]*al).astype(np.uint8))
