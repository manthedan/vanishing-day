"""The plan of the lake: where the ribbons of ruffled water run, and the old rower's course along them. Writes ground.png (three squares) and lake.json."""
from plan import *
from scipy.interpolate import splprep, splev
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf
NEAR, FAR = (-48., 0., 96.), (-280., -10., 560.); RN, RF, N = 4., 16., 1024                       # x0, z0, size of the two maps; how many metres the distance channel spans
# x, z, half width. Inside the picture these follow the painted bands; outside they fold back and forth and lead away behind the island.
COURSE = [(-34,14.6,.8),(-20,15.8,1),(-5.6,17,1.1),(0,17.9,1.1),(7.1,20,1.7),(11.8,21.6,1.5),(7.1,22.8,1.3),(0,21.2,1.3),(-6.7,20.2,.75),(-14,20.4,.8),(-19.5,22.2,.9),(-14,24.7,1.4),(-8.5,25.5,1.75),(0,26,1.6),(9.3,28,1.6),(14.6,29.2,1.3),(9.3,30,1.1),(0,32.7,1.6),(-12.5,37.8,1.6),(-30,44,2),(-45,54,2.4),
  (-39,67,3.5),(-25,75,5),(0,76,5.5),(24,72,11),(44,81,6),(56,98,4.5),(60,128,4),(55,160,4.5),(44,178,5),(23,184,6),(0,187,9),(-30,196,30),(-62,198,42),(-94,206,22),(-114,216,6),(-95,240,6),(-50,254,6.5),(0,262,6.5),(45,268,6.5),(95,286,6.5),(132,314,6),(100,342,7),(40,352,7.5),(-40,360,7.5),(-110,362,7),(-165,335,6.5),(-190,280,6),(-185,220,5.5),(-165,160,5),(-130,110,4.5),(-90,76,4),(-60,59,3)]
JOIN, REST = 20, 39                                                    # the course closes on this point; the rower waits at that one
STREAKS = [(-118,140,46,2.6,.05),(112,196,44,3.4,-.06),(160,246,58,3.6,.04),(-44,306,60,3.4,.03),(66,398,84,4.4,-.03),(-70,414,74,4.6,.02),(188,330,50,4.4,.08),(-160,404,44,4,-.05),(116,118,30,2.2,.1),(-92,34,18,1.1,.12),(70,40,20,1.2,-.1),(150,90,34,2.2,-.12),(40,45,9,.7,-.08),(-215,210,30,4,.4),(222,200,34,4,-.3),(30,438,70,4,0),(-28,28.5,7,.45,.05),(27,20.5,6,.4,-.04),(-46,109,17,5,.05)]
def course():
    P = np.array(COURSE, float); L = np.r_[P, P[JOIN:JOIN+1]]; tck, u = splprep(L.T, s=0, k=3, per=0); f = np.linspace(0, 1, 6000); q = np.array(splev(f, tck)).T; q[:, 2] = np.maximum(np.interp(f, u, L[:, 2]), .3)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))]; n = 2400; g = np.linspace(0, s[-1], n); q = np.stack([np.interp(g, s, q[:, i]) for i in range(3)], 1); at = lambda i: float(np.argmin(np.hypot(*(q[:n*3//4, :2]-P[i, :2]).T)))/(n-1); return q, s[-1], at(JOIN), at(REST)
def square(p, q, x0, z0, size, R):
    X, Z = np.meshgrid(x0+(np.arange(N)+.5)*size/N, z0+(np.arange(N)+.5)*size/N); t = cKDTree(q[:, :2]); pts = np.stack([X.ravel(), Z.ravel()], 1); d, i = t.query(pts, k=24, workers=2); e = (q[i, 2]-d); j = np.argmax(e, 1); r = np.arange(len(pts)); mask = (e[r, j] > 0).reshape(N, N); near = i[r, j]
    zz = np.maximum(Z, .1); px, py = 800+X/zz*p.F, p.hor+p.eye/zz*p.F; seen = (Z > p.ZC) & (px >= 0) & (px < 1599) & (py < p.H-1) & (Z < 235); lab = p.cls[np.clip(py, 0, p.H-1).astype(int), np.clip(px, 0, 1599).astype(int)]; seen &= lab >= STILL; mask = np.where(seen, lab == BAND, mask)
    dt = lambda m: cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5); sd = np.where(mask, dt(mask)-.5, .5-dt(~mask))*size/N; sd = gf(sd, 1.1); wob = gf(np.random.default_rng(3).normal(size=(N, N)), 7/size*N, mode='wrap'); sd = sd+wob/wob.std()*smooth(80, 170, Z)*2.6; d = np.gradient(q[:, :2], axis=0); a = np.arctan2(d[:, 1], d[:, 0]); c2, s2 = [gf(f(2*a)[near].reshape(N, N), 5) for f in (np.cos, np.sin)]; m = np.hypot(c2, s2)+1e-6
    return X, Z, sd, c2/m, s2/m, near.reshape(N, N)/(len(q)-1)
if __name__ == "__main__":
    p, _, _ = label(); q, length, join, rest = course(); a = square(p, q, *NEAR, RN); b = square(p, q, *FAR, RF); X, Z = b[:2]; st = np.full_like(X, -1e3)
    for x, z, half, w, t in STREAKS: c, s = np.cos(t), np.sin(t); u, v = ((X-x)*c+(Z-z)*s)/half, -(X-x)*s+(Z-z)*c; v = v+w*.6*np.sin(u*3+x); st = np.maximum(st, w*np.sqrt(np.maximum(1-u*u, 0))-np.abs(v)-np.maximum(np.abs(u)-1, 0)*half*.5)
    img = np.vstack([np.dstack([enc(a[2], -RN, RN), enc(a[3], -1, 1), enc(a[4], -1, 1)]), np.dstack([enc(b[2], -RF, RF), enc(b[3], -1, 1), enc(b[4], -1, 1)]), np.dstack([enc(b[5]), enc(np.clip(gf(st, 1), -RF, RF), -RF, RF), np.zeros((N, N), np.uint8)])]); cv2.imwrite(f"{p.web}/ground.png", img[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 9])
    json.dump(dict(near=NEAR, far=FAR, rn=RN, rf=RF, length=length, join=join, rest=rest, course=[[round(float(v), 2) for v in r] for r in q[::4]]), open(f"{p.web}/lake.json", "w"), separators=(",", ":")); print("course", round(length), "m, join", join, "rest", rest, os.path.getsize(f"{p.web}/ground.png")/1e6, "MB")
    v = np.where((a[2] > 0)[..., None], (190, 180, 175), (90, 70, 50)).astype(np.uint8); w = np.where((b[2] > 0)[..., None], (190, 180, 175), (90, 70, 50)).astype(np.uint8); w[st > 0] = (150, 200, 200); p.save("lakeplan.png", np.hstack([v[::-1], w[::-1]]))
