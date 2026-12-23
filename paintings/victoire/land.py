"""Where everything stands: the ground (read from land.js), the two places Cézanne stood, and the mountain, built twice: as he saw it about 1904 (A) and about 1887 (B)."""
import re, os, sys, numpy as np; from numba import njit
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, f"{HERE}/../../tools"); JS = open(f"{HERE}/../../web/worlds/victoire/land.js").read()
_s = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
_e = re.sub(r"\(z < 18\. \? \.16 : 1\.\)", "np.where(z < 18., .16, 1.)", re.search(r"land = \(x, z\) => (.*?);\n", JS, re.S)[1])
def land(x, z): x, z = np.asarray(x, float), np.asarray(z, float); return eval(_e, dict(smoothstep=_s, np=np, exp=np.exp, sqrt=np.sqrt, max=np.maximum, min=np.minimum, sin=np.sin, cos=np.cos, abs=np.abs), dict(x=x, z=z))
E2 = {k: float(v) for k, v in re.findall(r"(\w+): (-?[\d.]+)", re.search(r"E2 = \{(.*?)\}", JS)[1])}

class Eye:
    """A place a painter stood: turns picture points into places and back."""
    def __init__(s, x, z, yaw, F, hor, eye, H): s.x, s.z, s.yaw, s.F, s.hor, s.y, s.H = x, z, yaw, F, hor, float(land(x, z))+eye if yaw else eye, H; s.c, s.s = np.cos(yaw), np.sin(yaw)
    def at(s, px, py, d): a, b = (np.asarray(px, float)-800)/s.F*d, d*np.ones_like(np.asarray(px, float)); return s.x+a*s.c+b*s.s, s.y+(s.hor-np.asarray(py, float))/s.F*d, s.z-a*s.s+b*s.c
    def px(s, X, Y, Z): dx, dz = np.asarray(X)-s.x, np.asarray(Z)-s.z; a, b = dx*s.c-dz*s.s, dx*s.s+dz*s.c; b = np.where(np.abs(b) < .01, .01, b); return 800+a/b*s.F, s.hor-(np.asarray(Y)-s.y)/b*s.F, b
    def ground(s, px, py, far=400., near=1.5):
        px, py = np.asarray(px, float), np.asarray(py, float); d = np.full(px.shape, far); hit = np.zeros(px.shape, bool); q = near
        while q < far: X, Y, Z = s.at(px, py, q); new = ~hit & (Y <= land(X, Z)); d[new] = q; hit |= new; q *= 1.006
        return d
EYE = 2.4; A = Eye(0, 0, 0., 1600*3.2/3.4, 800, EYE, 1274); B = Eye(E2["x"], E2["z"], E2["yaw"], E2["F"], E2["HOR"], 1.6, int(E2["H"]))

# Each part of the mountain: its outline in the Cleveland picture, the same outline in the Courtauld one, how far off its crest and its foot are (A, then B's crest).
PARTS = dict(
  main=dict(a=[(-900,735),(-400,600),(-150,530),(0,490),(195,430),(290,398),(400,370),(500,345),(600,312),(700,262),(760,243),(820,222),(850,245),(900,252),(960,258),(985,262),(1000,285),(1020,320),(1045,350),(1095,400),(1125,448),(1150,490),(1200,545),(1300,610),(1500,700),(1700,760)],
            b=[(-600,690),(-200,650),(0,610),(150,570),(310,527),(370,517),(450,495),(500,475),(550,462),(600,445),(650,420),(695,397),(712,406),(738,407),(785,398),(815,410),(835,430),(860,455),(880,466),(905,478),(930,495),(950,518),(985,540),(1060,575),(1200,640),(1400,700)], z=400, foot=255, y=8, zb=385, rows=7),
  right=dict(a=[(905,745),(935,680),(965,620),(1000,541),(1045,512),(1100,508),(1145,498),(1180,512),(1250,518),(1330,520),(1385,525),(1410,550),(1450,575),(1500,608),(1550,632),(1600,650),(1700,690),(1850,745),(2050,790)],
             b=[(850,680),(862,640),(870,602),(900,575),(925,556),(960,548),(1000,543),(1050,543),(1070,553),(1090,565),(1110,574),(1120,579),(1140,583),(1165,588),(1200,600),(1230,612),(1300,635),(1380,660),(1480,690)], z=262, foot=163, y=0, zb=300, rows=5),
  far=dict(a=[(1250,790),(1340,735),(1440,690),(1500,668),(1560,655),(1650,650),(1800,640),(2000,650),(2300,690),(2700,760),(3200,800)],
           b=[(1100,640),(1150,600),(1180,586),(1250,570),(1350,554),(1450,530),(1550,510),(1700,490),(1900,500),(2300,580),(2800,690)], z=215, foot=154, y=0, zb=290, rows=4),
  arc2=dict(a=[(60,690),(150,600),(250,530),(340,502),(500,497),(600,492),(690,484),(730,492),(770,512),(810,540),(860,555),(900,590),(940,640),(990,700),(1050,780)],
            b=[(380,670),(430,640),(470,615),(505,592),(570,565),(620,550),(660,546),(720,550),(760,560),(800,575),(840,590),(880,610),(920,635),(960,660),(1010,690)], z=300, foot=205, y=3, zb=318, rows=4),
  arc1=dict(a=[(380,790),(430,740),(480,680),(520,625),(560,590),(600,567),(650,568),(700,578),(760,585),(820,605),(870,635),(905,700),(940,760),(990,800)],
            b=[(700,705),(750,680),(800,645),(840,627),(880,620),(930,630),(1000,648),(1080,645),(1200,648),(1270,662),(1330,685),(1380,692),(1430,700),(1480,708)], z=225, foot=153, y=0, zb=245, rows=4),
  left=dict(a=[(-1400,800),(-1000,740),(-600,690),(-350,650),(-100,640),(100,650),(300,690),(420,750),(500,800)],
            b=[(-900,740),(-600,700),(-250,660),(0,655),(150,630),(330,592),(480,578),(560,620),(640,690)], z=245, foot=158, y=0, zb=255, rows=4))

def meshes(step=(12, 24), seed=4):
    """For each part, a grid of corner points for A and for B: arrays [station][row][xyz]. Row 0 is the crest."""
    rng = np.random.default_rng(seed); out = {}
    for name, q in PARTS.items():
        a, b = np.array(q["a"], float), np.array(q["b"], float); m = q["z"]/A.F; keep = [0]
        for i in range(1, len(a)):
            if np.hypot(*(a[i]-a[keep[-1]]))*m > step[0] or i == len(a)-1: keep.append(i)
        t = []                                                 # stations: the corners of the outline, and points between where they are far apart
        for i, j in zip(keep[:-1], keep[1:]): n = max(1, round(np.hypot(*(a[j]-a[i]))*m/step[1])); t += [i+(j-i)*k/n for k in range(n)]
        t = np.array(t+[len(a)-1]); idx = np.arange(len(a)); ca, cb = [np.stack([np.interp(t, idx, c[:, k]) for k in (0, 1)], 1) for c in (a, b)]; R = q["rows"]
        PA, PB = [np.zeros((len(t), R+1, 3)) for _ in range(2)]; XA, XB = np.stack(A.at(ca[:, 0], ca[:, 1], q["z"]), 1), np.stack(B.at(cb[:, 0], cb[:, 1], q["zb"]), 1); run = q["z"]-q["foot"]; ax = np.array([B.s, 0, B.c])
        rib = np.cumsum(rng.normal(size=len(t))); rib = (rib-np.convolve(np.pad(rib, 3, mode="edge"), np.ones(7)/7, "valid")); rib = .16*rib/(np.abs(rib).max()+1e-6)       # buttresses: some stations run out further than their neighbours
        for r in range(R+1):
            s = r/R; j = rng.normal(size=(len(t), 3))*(0 if r in (0, R) else 1); fall = (1-s)**1.28; out_ = s+rib*np.sin(np.pi*s)+j[:, 2]*.028
            for P, X, back in ((PA, XA, np.array([0, 0, -1.])), (PB, XB, -ax)):
                yf = min(q["y"], 99); h = np.maximum(X[:, 1]-yf, 0); P[:, r] = X; side = np.array([-back[2], 0, back[0]]); P[:, r] += np.outer(out_*run, back)+np.outer(j[:, 0]*3.2, side); P[:, r, 1] = yf+h*np.clip(fall+rib*.55*np.sin(np.pi*s)+j[:, 1]*.035, 0, 1) if r else X[:, 1]
                if r == R: P[:, r, 1] = np.minimum(yf, X[:, 1])-1.5
        out[name] = (PA, PB, ca, cb)
    return out

@njit(cache=True)
def _tri(D, I, x, y, z, n):
    H, W = D.shape; a = (x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
    if abs(a) < 1e-9: return
    for j in range(max(0, int(np.floor(min(y)))), min(H-1, int(np.ceil(max(y))))+1):
        for i in range(max(0, int(np.floor(min(x)))), min(W-1, int(np.ceil(max(x))))+1):
            u = ((x[1]-i)*(y[2]-j)-(x[2]-i)*(y[1]-j))/a; v = ((x[2]-i)*(y[0]-j)-(x[0]-i)*(y[2]-j))/a; w = 1-u-v
            if u < -1e-6 or v < -1e-6 or w < -1e-6: continue
            q = 1/(u/z[0]+v/z[1]+w/z[2])
            if q < D[j, i]: D[j, i] = q; I[j, i] = n
def raster(eye, grids, W=1600):
    """Depth of the mountain at every pixel as seen from an eye, and which face it is."""
    D = np.full((eye.H, W), 1e9); I = np.full((eye.H, W), -1, np.int64); faces = []
    for name, P in grids.items():
        for i in range(P.shape[0]-1):
            for r in range(P.shape[1]-1):
                q = np.array([P[i, r], P[i+1, r], P[i+1, r+1], P[i, r+1]]); x, y, z = eye.px(q[:, 0], q[:, 1], q[:, 2]); n = len(faces); faces.append((name, i, r))
                if (z < 1).any(): continue
                for k in ((0, 1, 2), (0, 2, 3)): _tri(D, I, x[list(k)], y[list(k)], z[list(k)], n)
    return D, I, faces
if __name__ == "__main__":
    import cv2; M = meshes(); print("eye B", B.y, "stations", {k: v[0].shape for k, v in M.items()}); ims = []
    for eye, k, f, crop in ((A, 0, "cleveland", (.004, .005, .994, .994)), (B, 1, "courtauld", None)):
        im = cv2.imread(f"{HERE}/source/{f}.jpg")
        im = im[int(11448*crop[1]):int(11448*crop[3]), int(14368*crop[0]):int(14368*crop[2])] if crop else cv2.warpPerspective(im, cv2.getPerspectiveTransform(np.float32([(50, 30), (5980, 26), (5964, 4300), (66, 4300)]), np.float32([(0, 0), (1600, 0), (1600, 1156), (0, 1156)])), (1600, 1156), flags=cv2.INTER_AREA)
        im = cv2.resize(im, (1600, round(im.shape[0]*1600/im.shape[1])), interpolation=cv2.INTER_AREA); eye.H = im.shape[0]; D, I, F = raster(eye, {n: v[k] for n, v in M.items()}); xx, yy = np.meshgrid(np.arange(1600), np.arange(eye.H)); g = eye.ground(xx[::4, ::4], yy[::4, ::4]); g = cv2.resize(g, (1600, eye.H)); T = np.minimum(D, np.where(g >= 399, 1e9, g)); print(f, im.shape)
        v = im.copy(); ln = np.log(np.clip(T, 3, 500)); col = cv2.applyColorMap(((ln-ln.min())/(ln.max()-ln.min())*255).astype(np.uint8), cv2.COLORMAP_TURBO); col[T > 1e8] = 255; edge = (np.abs(np.diff(I, axis=0, prepend=I[:1])) > 0) | (np.abs(np.diff(I, axis=1, prepend=I[:, :1])) > 0); v = cv2.addWeighted(v, .7, col, .3, 0); v[edge & (D <= T)] = (255, 255, 255); ims.append(cv2.resize(v, (1500, round(eye.H*1500/1600))))
    cv2.imwrite(f"{HERE}/build/land.png", np.vstack(ims))
    X, Z = np.meshgrid(np.linspace(-130, 130, 1040), np.linspace(-70, 190, 1040)); h = land(X, Z); s = cv2.applyColorMap(((h+9)/20*255).clip(0, 255).astype(np.uint8), cv2.COLORMAP_TURBO); s[(np.abs(h-np.round(h)) < .04)] = 0
    for x, z in ((0, 0), (E2["x"], E2["z"])): cv2.circle(s, (int((x+130)*4), int((z+70)*4)), 6, (255, 255, 255), -1)
    cv2.imwrite(f"{HERE}/build/plan.png", s[::-1])
