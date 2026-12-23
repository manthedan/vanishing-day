"""Google's scan has the drawing, Dalbera's photograph has the colour. Line the two up, fit one smooth colour table (Lab -> Lab) on matching areas, and write
the scan with its colours moved: build/church.png. Only the table comes from the photograph; every brush mark is the scan's."""
import cv2, os, numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
D = os.path.dirname(os.path.abspath(__file__)); a = cv2.imread(D+"/source/google.jpg"); b = cv2.imread(D+"/source/dalbera.jpg")
lab = lambda i: cv2.cvtColor(i.astype(np.float32)/255, cv2.COLOR_BGR2LAB)
w = 1100; fa, fb = w/a.shape[1], w/b.shape[1]; A, B = [cv2.resize(i, None, fx=f, fy=f, interpolation=cv2.INTER_AREA) for i, f in ((a, fa), (b, fb))]
g = lambda i: cv2.createCLAHE(3, (8, 8)).apply(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY)); s = cv2.SIFT_create(9000); ka, da = s.detectAndCompute(g(A), None); kb, db = s.detectAndCompute(g(B), None)
m = [x for x, y in cv2.BFMatcher().knnMatch(da, db, k=2) if x.distance < .75*y.distance]; pa, pb = np.float32([ka[x.queryIdx].pt for x in m]), np.float32([kb[x.trainIdx].pt for x in m])
M, ok = cv2.findHomography(pb, pa, cv2.RANSAC, 4); print(len(m), "matches,", int(ok.sum()), "agree"); Bw = cv2.warpPerspective(B, M, (A.shape[1], A.shape[0]), flags=cv2.INTER_AREA, borderValue=(0, 0, 0)); inside = cv2.warpPerspective(np.ones(B.shape[:2], np.uint8), M, (A.shape[1], A.shape[0])) > 0
flow = cv2.DISOpticalFlow_create(2).calc(g(A), g(Bw), None); flow = cv2.GaussianBlur(flow, (0, 0), 25); yy, xx = np.mgrid[:A.shape[0], :A.shape[1]].astype(np.float32); Bw = cv2.remap(Bw, xx+flow[..., 0], yy+flow[..., 1], cv2.INTER_LINEAR)
LA, LB = lab(cv2.GaussianBlur(A, (0, 0), 2)), lab(cv2.GaussianBlur(Bw, (0, 0), 2)); ok = cv2.erode(inside.astype(np.uint8), np.ones((31, 31))) > 0; ok[:20] = ok[-20:] = False; ok[:, :20] = ok[:, -20:] = False
# leave out lens glare and places where the two are not lined up
# the table: 25 x 33 x 33 boxes over L, a, b, holding the shift in colour, filled in by ever wider blurs where the painting has no such colour
N = (25, 33, 33); lo, hi = np.array([0, -60, -110.]), np.array([100, 90, 90.]); T = lambda q: (q-lo)/(hi-lo)*(np.array(N)-1)
p, d = LA[ok], LB[ok]-LA[ok]; i = np.round(T(p)).astype(int); W = np.zeros(N); S = np.zeros((*N, 3)); np.add.at(W, tuple(i.T), 1.); np.add.at(S, tuple(i.T), d); out = np.zeros((*N, 3)); w0 = 0
for sg in (.8, 1.4, 2.4, 4, 7, 14): ww = gaussian_filter(W, sg); c = np.stack([gaussian_filter(S[..., k], sg) for k in range(3)], -1)/np.maximum(ww, 1e-9)[..., None]; k = np.clip(ww/12., 0, 1)*(1-w0); out += c*k[..., None]; w0 = w0+k
out /= np.maximum(w0, 1e-6)[..., None]
def apply(img, amount=1.):
    q = lab(img); at = T(q.reshape(-1, 3)).T; sh = np.stack([map_coordinates(out[..., k], at, order=1, mode="nearest") for k in range(3)], -1).reshape(q.shape); r = cv2.cvtColor((q+sh*amount).astype(np.float32), cv2.COLOR_LAB2BGR); return np.clip(r*255+.5, 0, 255).astype(np.uint8)
C = apply(A); blur = lambda q, sg: np.stack([cv2.GaussianBlur((q[..., k]*ok).astype(np.float32), (0, 0), sg)/np.maximum(cv2.GaussianBlur(ok.astype(np.float32), (0, 0), sg), .05) for k in range(3)], -1)
rest = blur(lab(C)-LB, 60); print("left over, L a b:", np.abs(rest).mean((0, 1)).round(1))
# a table averages, so it flattens: measure how much livelier the photograph's strokes are, in the sky and elsewhere, and give the scan's strokes that much back
hp = lambda q: q-cv2.GaussianBlur(q, (0, 0), 14); blue = LA[..., 2] < -25; gain = {}
for n, k in (("blue", blue & ok), ("rest", ~blue & ok)): r = [np.percentile(np.abs(hp(cv2.GaussianBlur(q, (0, 0), 1.6)))[k], 80, axis=0) for q in (lab(C), lab(Bw))]; gain[n] = r[1]/r[0]; print(n, "photograph / fitted contrast", gain[n].round(2))
def finish(img, gb=(1.25, 1.15, 1.15), gr=(1.04, 1.12, 1.12), broad=.75):
    f = img.shape[1]/A.shape[1]; q = lab(apply(img)); bl = cv2.GaussianBlur((lab(img)[..., 2] < -25).astype(np.float32), (0, 0), 4*f)[..., None]; low = cv2.resize(cv2.GaussianBlur(cv2.resize(q, (A.shape[1], A.shape[0]), interpolation=cv2.INTER_AREA), (0, 0), 14), (img.shape[1], img.shape[0]), interpolation=cv2.INTER_CUBIC)
    g = np.array(gb)*bl+np.array(gr)*(1-bl); r = low+(q-low)*g-cv2.resize(rest, (img.shape[1], img.shape[0]))*broad; r[..., 0:1] -= 3.5*bl; r[..., 2:3] -= 3*bl; return np.clip(cv2.cvtColor(r.astype(np.float32), cv2.COLOR_LAB2BGR)*255+.5, 0, 255).astype(np.uint8)
C2 = finish(A); f = lambda i: cv2.resize(i, None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA); cv2.imwrite(D+"/build/colour.png", np.hstack([f(C), f(C2), f(Bw)])); big = finish(a); cv2.imwrite(D+"/build/church.png", big)
z = lambda i, x, y: cv2.resize(i, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)[2*y:2*y+560, 2*x:2*x+650]
cv2.imwrite(D+"/build/colour2.png", np.vstack([np.hstack([z(i, x, y) for i in (A, C2, Bw)]) for x, y in ((100, 100), (500, 1050))]))
