"""Take the rain off the print. Hiroshige's rain was printed from two blocks: black lines leaning about 5 degrees, grey ones about 10. This finds the lines, lifts their ink and closes the paper behind them.
Output, 3200 wide: build/dry.png (the print without rain), build/ink.png (the rain alone: how much light each spot takes away), build/rain.json (every line as x0, y0, x1, y1, width in 1600-wide pixels)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../tools")); import queue_up
import cv2, json, numpy as np
from numba import njit
cv2.setNumThreads(6); D = os.path.dirname(os.path.abspath(__file__)); S = 2; W, H = 1600*S, 2467*S
# the bridge's outlines, read off the print (1600 wide): upper and lower edge of the far and the near railing
X = np.arange(0, 1601, 50)
FT = np.interp(X, [0, 50, 100, 150, 200, 250, 400, 450, 500, 550, 650, 700, 750, 800, 850, 900, 1050, 1100, 1250, 1300, 1350, 1400, 1450, 1500, 1550, 1600], [1755, 1737, 1722, 1705, 1690, 1670, 1617, 1600, 1581, 1563, 1535, 1520, 1508, 1492, 1480, 1467, 1432, 1423, 1402, 1393, 1384, 1376, 1370, 1365, 1358, 1352])
FB = np.interp(X, [0, 50, 100, 150, 200, 250, 300, 450, 500, 550, 600, 700, 750, 800, 850, 1050, 1100, 1200, 1250, 1300, 1350, 1400, 1450, 1500, 1550, 1600], [1857, 1840, 1822, 1806, 1790, 1770, 1750, 1685, 1661, 1640, 1625, 1598, 1587, 1572, 1559, 1515, 1505, 1484, 1473, 1458, 1449, 1443, 1433, 1427, 1420, 1412])
NT = np.array([2130, 2112, 2088, 2067, 2045, 2022, 2000, 1982, 1958, 1937, 1918, 1895, 1875, 1855, 1833, 1813, 1785, 1765, 1747, 1733, 1716, 1698, 1683, 1668, 1655, 1640, 1627, 1612, 1600, 1588, 1575, 1565, 1552.])
NB = np.array([2245, 2220, 2198, 2175, 2152, 2127, 2102, 2077, 2052, 2030, 2007, 1985, 1960, 1938, 1915, 1893, 1865, 1845, 1828, 1807, 1790, 1773, 1753, 1737, 1722, 1707, 1692, 1677, 1662, 1650, 1640, 1628, 1614.])
PEOPLE = [[(252, 1672), (330, 1596), (445, 1690), (470, 1880), (300, 1838)], [(560, 1560), (585, 1515), (660, 1530), (715, 1660), (725, 1745), (595, 1735)], [(870, 1425), (975, 1378), (1060, 1440), (1030, 1620), (880, 1640)], [(1105, 1560), (1118, 1400), (1240, 1350), (1250, 1440), (1210, 1550)], [(100, 1312), (225, 1215), (290, 1250), (300, 1300), (120, 1325)]]
CARD = [(1170, 85, 1424, 345), (1410, 48, 1528, 508), (60, 1988, 162, 2356)]          # title and signature
def along(a, img, L):                                          # mean along a direction, a degrees from upright and leaning like /, by shearing the picture until such lines stand straight
    t = np.tan(np.radians(a)); sh = cv2.warpAffine(img, np.float32([[1, t, -t*H/2], [0, 1, 0]]), (W, H)); return cv2.warpAffine(cv2.blur(sh, (1, L)), np.float32([[1, -t, t*H/2], [0, 1, 0]]), (W, H))
@njit(cache=True)
def heal(im, m, slope0, reach, strict):                                # close each gap from its two sides, along whichever slope joins them best
    h, w, _ = im.shape; out = im.copy(); far = np.zeros((h, w), np.int32)
    for y in range(h):
        x = 0
        while x < w:
            if not m[y, x]: x += 1; continue
            e = x
            while e < w and m[y, e]: e += 1
            mid = (x+e-1)/2.; half = (e-x)/2.+1.5; bs = slope0[y, x]; bc = 1e9
            if half < reach:
                for k in range(-8, 9):
                    s = slope0[y, x]+k*.07; c = .6*abs(k); n = 0
                    for q in range(3):
                        d = half+q; yl, yr = int(round(y-d*s)), int(round(y+d*s)); xl, xr = int(mid-d), int(mid+d+.5)
                        if 0 <= yl < h and 0 <= yr < h and 0 <= xl and xr < w:
                            for j in range(3): c += abs(float(im[yl, xl, j])-float(im[yr, xr, j]))/3
                            n += 1
                    if n and c/n < bc: bc = c/n; bs = s
            if strict[y, x] and bc > 26:                          # the rain runs along a figure's own contour here: leave it
                x = e; continue
            for u in range(x, e):
                t = (u-x+.5)/(e-x); dl, dr = u-x+1+int((u*7+y*13) % 3), e-u+int((u*5+y*11) % 3)
                yl, yr = min(max(int(round(y-dl*bs)), 0), h-1), min(max(int(round(y+dr*bs)), 0), h-1); xl, xr = max(u-dl, 0), min(u+dr, w-1)
                for j in range(3): out[y, u, j] = im[yl, xl, j]*(1-t)+im[yr, xr, j]*t if 0 < x and e < w else im[y, x-1 if x > 0 else min(e, w-1), j]
            x = e
    return out
if __name__ == "__main__":
    im = cv2.resize(cv2.imread(f"{D}/build/crop.png"), (W, H), interpolation=cv2.INTER_AREA); g = cv2.GaussianBlur(cv2.cvtColor(im.astype(np.float32)/255, cv2.COLOR_BGR2GRAY), (3, 3), .6)
    wide = cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((1, 19), np.uint8)); dark = np.clip(1-g/np.maximum(wide, .04), 0, 1); yy = np.arange(H)[:, None]/S; xs = np.arange(W)/S
    wood = (cv2.GaussianBlur(cv2.medianBlur(im, 5), (0, 0), 1.5).max(2) < 92) & (yy > np.interp(xs, X, NB+18)[None]); wood = cv2.morphologyEx(wood.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB); blue = cv2.blur(lab[..., 2], (9, 9)) < 112
    wood[(yy > np.interp(xs, X, NB+18)[None]) & blue] = 0; wood = cv2.morphologyEx(wood, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))); cv2.imwrite(f"{D}/build/wood.png", wood*255); wood = cv2.dilate(wood, np.ones((5, 7), np.uint8))
    man = np.zeros((H, W), np.uint8); [cv2.fillPoly(man, [np.int32(np.array(p)*S)], 1) for p in PEOPLE]; obj = man | ((yy > np.interp(xs, X, FT-6)[None]) & (yy < np.interp(xs, X, FB+4)[None]) | (yy > np.interp(xs, X, NT-6)[None]) & (yy < np.interp(xs, X, NB+22)[None])).astype(np.uint8)
    card = np.zeros((H, W), np.uint8); [cv2.rectangle(card, (a*S, b*S), (c*S, d*S), 1, -1) for a, b, c, d in CARD]
    night = np.interp(yy, [0, 90, 200, 330, 2200, 2330], [.5, .5, .8, 1, 1, .75]); valid = (1-(wood | card)).astype(np.float32); hit = np.clip(dark/(.17*night), 0, 1).astype(np.float32)*valid; best = np.zeros((H, W), np.float32); long_ = best.copy(); ang = best.copy()
    for a in np.arange(3, 13.6, .5):
        n1, n2 = along(a, valid, 91), along(a, valid, 401); r = along(a, hit, 91)/np.maximum(n1, .35); l = along(a, hit, 401)/np.maximum(n2, .3); q = np.minimum(r, l*1.6); m = q > best; best[m] = q[m]; long_[m] = l[m]; ang[m] = a
    murk = np.interp(yy, [150, 230, 2270, 2330], [1, 0, 0, 1]); ok = np.where(man > 0, (long_ > .70) & (best > .74), np.where(obj > 0, (long_ > .62) & (best > .66), best > .56+.27*murk)); core = ok & (dark > .055*night) & (valid > 0); core = cv2.morphologyEx(core.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 1), np.uint8))
    n, lb, st, _ = cv2.connectedComponentsWithStats(core, connectivity=8); keep = st[:, 3] > 22; keep[0] = False; core = keep[lb].astype(np.uint8); mask = cv2.dilate(core, np.ones((3, 5), np.uint8)); mask[valid == 0] = 0
    slope0 = np.where((yy > np.interp(xs, X, FT-10)[None]) & (yy < np.interp(xs, X, NB+30)[None]), -.30, 0.).astype(np.float32); dry = heal(im, mask, slope0, 24., man)
    dry = heal(dry, (cv2.dilate(((cv2.morphologyEx(cv2.cvtColor(dry, 6), cv2.MORPH_CLOSE, np.ones((1, 15), np.uint8)).astype(int)-cv2.cvtColor(dry, 6)) > 9).astype(np.uint8)*(best > .62)*(obj == 0)*(valid > 0).astype(np.uint8), np.ones((3, 3), np.uint8))).astype(np.uint8), slope0, 24., man)
    ink = np.clip(1-(im.astype(np.float32)+4).mean(2)/(dry.astype(np.float32)+4).mean(2), 0, 1); ink[(cv2.dilate(mask, np.ones((3, 3), np.uint8)) == 0)] = 0
    cv2.imwrite(f"{D}/build/base.png", im); cv2.imwrite(f"{D}/build/dry.png", dry); cv2.imwrite(f"{D}/build/ink.png", (ink*255).astype(np.uint8)); np.save(f"{D}/build/ang.npy", ang.astype(np.float16)); np.save(f"{D}/build/best.npy", best.astype(np.float16)); print("rain covers", mask.mean().round(3))
