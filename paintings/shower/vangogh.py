"""Van Gogh's copy, laid over the print: his bridge has the same twelve far posts and eleven near ones, so post by post, shoreline and pile feet, it can be stretched until the two agree.
Output, 3200 wide: build/vg.png (his picture in the print's coordinates), build/vgframe.png (his painted border with the characters, opening cut to the print's shape)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../tools")); import queue_up
import cv2, numpy as np
from scipy.interpolate import RBFInterpolator
from rain import FT, FB, NT, NB, X
D = os.path.dirname(os.path.abspath(__file__)); S = 2; W, H = 1600, 2467; OX, OY = 500, 400                      # OX, OY: corner of the enlargement these points were read from
FP, NP = [78, 222, 365, 503, 632, 758, 893, 1032, 1160, 1283, 1408, 1532], [45, 215, 380, 530, 680, 815, 955, 1090, 1222, 1358, 1488]
vx = lambda x: x*2; vy = lambda y: 2300+y*2                                                                      # points below were read off a half-size view that starts at row 2300
far = [(55, 460, 550), (135, 428, 512), (250, 385, 458), (355, 338, 412), (462, 304, 365), (565, 262, 326), (672, 232, 296), (768, 207, 268), (907, 180, 243), (995, 160, 224), (1080, 143, 205), (1168, 128, 188), (1260, 117, 172), (1330, 110, 160)]
near = [(55, 765, 862), (118, 738, 826), (255, 680, 754), (405, 607, 678), (503, 565, 628), (607, 515, 577), (720, 466, 523), (840, 415, 468), (938, 378, 430), (1033, 345, 395), (1130, 315, 362), (1224, 285, 336), (1330, 255, 307)]
P = [((120, 100), (0, 0)), ((800, 98), (427, 0)), ((1500, 96), (866, 0)), ((2100, 98), (1240, 0)), ((2672, 100), (1600, 0)), ((108, 4442), (0, 2467)), ((1065, 4425), (598, 2467)), ((720, 4425), (372, 2467)), ((1600, 4430), (930, 2467)), ((2150, 4428), (1290, 2467)), ((2665, 4424), (1600, 2467)),
     ((125, 1605), (0, 848)), ((500, 1650), (238, 872)), ((1000, 1725), (552, 910)), ((1500, 1815), (866, 972)), ((2000, 1905), (1180, 1022)), ((2300, 1960), (1368, 1065)), ((2655, 2000), (1600, 1083)), ((420, 1205), (120, 588)), ((1000, 1310), (440, 652)), ((1450, 1400), (750, 687)), ((1800, 1480), (1090, 768)), ((2600, 1715), (1570, 862)),
     ((118, 700), (0, 330)), ((2675, 700), (1600, 330)), ((250, 2370), (92, 1287)), ((1190, 2478), (775, 1346)), ((115, 2700), (0, 1420)), ((2664, 2250), (1600, 1220))]
P += [((vx(a), vy(b)), c) for a, b, c in [(710, 970, (815, 2391)), (890, 985, (1040, 2428)), (1070, 940, (1290, 2375)), (1275, 905, (1565, 2318))]]
for (x, t, b), p in zip(far, [0]+FP+[1600]): P += [((vx(x), vy(t)), (p, np.interp(p, X, FT))), ((vx(x), vy(b)), (p, np.interp(p, X, FB)))]
for (x, t, b), p in zip(near, [0]+NP+[1600]): P += [((vx(x), vy(t)), (p, np.interp(p, X, NT))), ((vx(x), vy(b)), (p, np.interp(p, X, NB)))]
src = np.array([a for a, _ in P], float); dst = np.array([b for _, b in P], float); src[dst[:, 0] == 0, 0] += 18; src[dst[:, 0] == W, 0] -= 16; src[dst[:, 1] == 0, 1] += 16; src[dst[:, 1] == H, 1] -= 20      # a finger inside his red edge
if __name__ == "__main__":
    im = cv2.imread(f"{D}/source/vangogh.jpg"); f = RBFInterpolator(dst/1000, src, kernel="thin_plate_spline", smoothing=2e-4); r = np.hypot(*(f(dst/1000)-src).T); print("landmarks", len(P), "left over (his pixels)", r.mean().round(1), r.max().round(1))
    gx, gy = np.meshgrid(np.arange(0, W+20, 20.), np.arange(0, H+20, 20.)); g = f(np.stack([gx.ravel(), gy.ravel()], 1)/1000).reshape(*gx.shape, 2).astype(np.float32); big = cv2.resize(g, None, fx=20*S, fy=20*S, interpolation=cv2.INTER_CUBIC); o = 10*S; big = big[o:o+H*S, o:o+W*S]
    out = cv2.remap(im, big[..., 0]+OX, big[..., 1]+OY, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); cv2.imwrite(f"{D}/build/vg.png", out)
    a = cv2.resize(out, (W//2, H//2), interpolation=cv2.INTER_AREA); b = cv2.resize(cv2.imread(f"{D}/build/base.png"), (W//2, H//2), interpolation=cv2.INTER_AREA); cv2.imwrite(f"{D}/look/reg.png", np.hstack([a, cv2.addWeighted(a, .5, b, .5, 0)]))
