"""Every line of rain in the print, one by one: build/lines.json, rows of [x0, y0, x1, y1, width, strength] from the top down, in 1600-wide pixels. Needs rain.py's build/ink.png."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../tools")); import queue_up
import cv2, json, numpy as np
from numba import njit
D = os.path.dirname(os.path.abspath(__file__)); W, H = 1600, 2467
@njit(cache=True)
def runs(m, angs, gap, least):                                 # along every slant and every start: stretches where the ink holds out
    h, w = m.shape; out = []
    for ia in range(len(angs)):
        t = np.tan(np.radians(angs[ia])); wide = int(w+t*h)+2
        for c in range(wide):                                  # x = c - t*y
            y0 = max(0, int((c-w)/t)+1); y1 = min(h, int(c/t)+1); start = -1; last = -1; n = 0
            for y in range(y0, y1+1):
                hit = False
                if y < y1:
                    x = c-t*y; i = int(x)
                    if 0 <= i < w-1: hit = m[y, i] > 0 or m[y, i+1] > 0
                if hit:
                    if start < 0: start = y; n = 0
                    n += 1; last = y
                elif start >= 0 and (y-last > gap or y == y1):
                    L = last-start+1
                    if L >= least and n/L > .62: out.append((float(ia), float(c), float(start), float(last), n*(n/L)))
                    start = -1
    return out
@njit(cache=True)
def choose(m, ink, order, R, angs):                            # longest and fullest first; each takes its ink with it
    h, w = m.shape; free = m.copy(); keep = []
    for k in order:
        ia, c, a, b, _ = R[k]; t = np.tan(np.radians(angs[int(ia)])); n = 0; got = 0
        for y in range(int(a), int(b)+1):
            i = int(c-t*y); n += 1
            if free[y, max(i, 0)] or free[y, min(i+1, w-1)]: got += 1
        if got < .6*n or got < 26: continue
        s = 0.; q = 0
        for y in range(int(a), int(b)+1):
            i = int(c-t*y)
            for j in range(max(i-3, 0), min(i+5, w)):
                if free[y, j]: s += ink[y, j]; q += 1; free[y, j] = 0
        keep.append((c-t*a, a, c-t*b, b, q/max(n, 1), s/max(q, 1)))
    return keep, free
if __name__ == "__main__":
    ink = cv2.resize(cv2.imread(f"{D}/build/ink.png", 0), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)/255; m = (ink > .07).astype(np.uint8)
    angs = np.arange(2.5, 14.1, .25); R = np.array(runs(m, angs, 26, 40)); order = np.argsort(-R[:, 4]); keep, free = choose(m, ink, order, R, angs); keep = np.array(keep); a = np.degrees(np.arctan2(keep[:, 0]-keep[:, 2], keep[:, 3]-keep[:, 1]))
    print(len(R), "runs ->", len(keep), "lines; ink explained", round(1-(ink*free).sum()/(ink*m).sum(), 3)); print("slants", np.histogram(a, np.arange(2, 15))[0], "lengths", np.percentile(keep[:, 3]-keep[:, 1], [5, 25, 50, 75, 95]).round(), "width", np.percentile(keep[:, 4], [5, 50, 95]).round(1))
    json.dump([[round(float(v), 1) for v in r[:5]]+[round(float(r[5]), 3)] for r in keep], open(f"{D}/build/lines.json", "w")); v = np.full((H, W, 3), 255, np.uint8)
    for x0, y0, x1, y1, w, s in keep: g = np.degrees(np.arctan2(x0-x1, y1-y0)); cv2.line(v, (int(x0*8), int(y0*8)), (int(x1*8), int(y1*8)), (40, 40, 40) if g < 7.8 else (200, 120, 40), max(1, int(round(w*.7))), cv2.LINE_AA, 3)
    cv2.imwrite(f"{D}/build/lines.png", v)
