"""The coast the picture shows, and the coast round it, as one height map. Whatever Munch painted is put exactly where he painted it: for every column of the picture
each rock has a foot and a skyline at rows read off the scan, and I choose how far away they are. Behind the skylines and beyond the edges the land is invented."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, label as components, binary_dilation, distance_transform_edt
from numba import njit
EYE, SEA_Y, ZC, HW = 3.2, -9.6, 6.4, 4.6
X0, Z0, SIZE, N = -96., -84., 208., 832                           # the map: 25 cm to a cell
ease = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
def noise(x, z, seed):                                           # smooth value noise, about -1..1
    g = np.random.default_rng(seed).uniform(-1, 1, (64, 64)); return map_coordinates(g, [np.asarray(z) % 64, np.asarray(x) % 64], order=3, mode="grid-wrap")*1.3
def dome(X, Z, cx, cz, rx, rz, h, turn=0., sharp=2.):            # a rounded rock, scraped smooth by ice: gentle on one side
    c, s = np.cos(turn), np.sin(turn); u, v = ((X-cx)*c+(Z-cz)*s)/rx, (-(X-cx)*s+(Z-cz)*c)/rz; v = np.where(v > 0, v*1.35, v*.85); r = u*u+v*v; return h*np.maximum(0, 1-r**(sharp/2))**.8

def make(O, F, HOR):
    """O: outlines (dict of polylines in picture points). Returns X, Z, height, and which thing each cell belongs to."""
    X, Z = np.meshgrid(X0+(np.arange(N)+.5)*SIZE/N, Z0+(np.arange(N)+.5)*SIZE/N); zz = np.maximum(Z, .5)
    col = np.clip(800+X/zz*F, 4, 1596); col[Z < .5] = np.where(X[Z < .5] < 0, 4, 1596)                       # beyond the edge of the picture its outermost column goes on
    row = lambda k, c=col: np.interp(c, *zip(*sorted(O[k])))
    S = lambda r: (r-HOR)/F                                      # slope of the line of sight
    line = lambda c, pts: np.interp(c, *zip(*pts))
    # the valley floor, from the frame down to the beach
    floor = np.interp(Z, [-100, 6.6, 9, 11.5, 15, 18, 24, 40, 60, 64, 72, 90, 130], [.1, .16, -.95, -2.06, -2.95, -3.55, -4.35, -6.35, -8.75, -9.35, -10.1, -12, -14])
    best = floor.copy(); what = np.where(Z < 6.6, 13, 13)
    def put(h, ok, k): m = ok & (h > best); best[m] = h[m]; what[m] = k
    def thing(k, top, zt, yb, zb, shape, back=.35, ok=True):
        """A rock with its foot at depth zb (height yb) and its skyline on row `top` at depth zt; steep at the foot, round at the top; falls away behind."""
        yt = EYE-S(top)*zt; t = np.clip((Z-zb)/(zt-zb), 0, 1); h = yb+(yt-yb)*shape(t); beyond = np.maximum(Z-zt, 0); h = np.where(Z > zt, yt-np.maximum(S(top), 0)*beyond-back*(np.sqrt(beyond*beyond+1.2)-np.sqrt(1.2)), h)
        put(np.where(Z < zb, -99, h), np.broadcast_to(ok, X.shape), k)
    round_ = lambda p: lambda t: 1-(1-t)**p
    # meadow: a bowl
    lip = line(col, [(440,48),(500,54),(560,58),(700,60),(850,60),(960,59),(1040,56),(1100,52)]); y_lip = EYE-S(row("shore"))*lip; near = 20.; y_near = EYE-S(752.)*near
    t = np.clip((Z-near)/(lip-near), 0, 1); m = y_near+(y_lip-y_near)*t; m = np.where(Z > lip, y_lip-(Z-lip)*.32-.02*(Z-lip)**2, m); inside = (col > 425) & (col < 1090) & (Z > near-3); put(m, inside, 4)
    thing(7, row("ld_top"), line(col, [(0,18),(200,18),(400,19),(451,18.5),(521,16.5)]), -2.06, 11.5, round_(2.6), .42, col < 540)
    thing(8, row("cr_top"), line(col, [(505,15),(560,14.6),(629,15.6),(640,16),(706,17),(760,18.5),(860,18.5),(965,19.5)]), -2.06, 11.5, round_(1.5), .3, (col > 500) & (col < 975))
    thing(9, row("rs_top"), line(col, [(930,19),(965,21),(1042,33),(1086,39),(1165,38),(1210,34),(1247,31),(1322,28),(1400,26),(1450,25),(1525,23),(1600,22)]), -2.06, 11.5, round_(1.7), .3, col > 950)
    lhz = line(col, [(0,52),(200,54),(275,54),(315,52),(364,50),(446,46)]); thing(10, row("lh_top"), lhz, line(col, [(0,-2.4),(200,-2.6),(402,-4.1),(446,-4.6)]), 32., lambda t: ease(0, 1, t)**.55, .5, col < 452)
    rhz = line(col, [(1116,50),(1187,48),(1247,52),(1285,55),(1326,57),(1450,60),(1600,61)]); thing(11, row("rh_top"), rhz, line(col, [(1100,-5.6),(1187,-4.6),(1300,-3.8),(1600,-3.2)]), line(col, [(1100,42),(1300,41),(1600,38)]), lambda t: ease(0, 1, t)**.5, .55, col > 1110)
    H = best
    # a sheltered shelf by the water behind the left headland, where the painter could not see it: room for pines
    y_top = EYE-S(row("lh_top"))*lhz; past = np.maximum(Z-lhz, 0); steep = y_top-1.25*(np.sqrt(past*past+1.2)-np.sqrt(1.2)); shelf = np.interp(Z, [54, 62, 69, 74, 80], [-8.0, -8.35, -9.0, -10.3, -12.5])
    H = np.where((Z > lhz) & (col < 452), H+(np.maximum(np.minimum(H, steep), shelf)-H)*ease(215, 285, col), H)
    # ---------- beyond the picture ----------
    aside = np.maximum(np.abs(X)-np.maximum(Z, 0)*800/F, 0); wild = np.maximum(ease(2, 22, aside), ease(5.5, 0, Z)*ease(0, 1, np.maximum(ease(3.5, -1, Z), ease(HW+.5, HW+4, np.abs(X)))))   # 0 in the painter's view, 1 well outside it
    swell = 1.5*noise(X*.045+3, Z*.045+9, 5)+.7*noise(X*.11, Z*.11, 6)+.22*noise(X*.27, Z*.27, 7); r = np.hypot(X, np.minimum(Z-4, 0))
    inland = 10*ease(16, 84, -Z)+4*ease(20, 84, np.abs(X)); coast = 62+7*noise(X*.03+7, X*0+2, 8)-9*ease(40, 90, np.abs(X)); cliff = ease(-1, 13, coast-Z); wall = 4.2*np.exp(-((coast-9-Z)/9)**2)
    P = (SEA_Y-3.5)*(1-cliff)+(.1+(swell+inland)*ease(3, 16, r)+wall)*cliff; rng = np.random.default_rng(12); placed = []
    for _ in range(420):                                         # roches moutonnées, lying along the ice's way to the sea
        cx, cz = rng.uniform(-92, 92), rng.uniform(-80, 48); a = rng.uniform(2.4, 9.5)
        if np.hypot(cx, min(cz-4, 0)) < a*1.7+4.5 or (cz > 0 and abs(cx) < cz*800/F+a*1.4+2) or any(np.hypot(cx-u, cz-v) < (a+b)*1.02 for u, v, b in placed): continue
        placed.append((cx, cz, a)); P = P+dome(X, Z, cx, cz, a*rng.uniform(1.1, 1.8), a, a*rng.uniform(.22, .44), rng.uniform(-.5, .5), 2.6)*cliff
    q = P/1.25+.9*noise(X*.06+5, Z*.06+1, 31)+.25*noise(X*.21, Z*.21, 32); fr = q-np.floor(q); ledge = (ease(.30, .70, fr)-fr)*1.25*np.clip(noise(X*.075+8, Z*.075+4, 33)*1.6+.35, 0, 1)*ease(5, 12, r)      # here and there the ice broke the rock off in ledges
    P = P+ledge*cliff; H = H*(1-wild)+P*wild
    # the reef: from the foot of the right headland out into the sun's road
    spine = np.array([(17.5,59),(20,66),(23.5,74),(26,83),(26,92),(23,100),(18,106)], float); d = np.full(X.shape, 1e9); along = np.zeros(X.shape)
    for i, (a, b) in enumerate(zip(spine[:-1], spine[1:])):
        ab = b-a; tt = np.clip(((X-a[0])*ab[0]+(Z-a[1])*ab[1])/(ab@ab), 0, 1); q = np.hypot(X-a[0]-ab[0]*tt, Z-a[1]-ab[1]*tt); mm = q < d; d[mm] = q[mm]; along[mm] = (i+tt)[mm]
    wide = np.interp(along, [0, 1, 2, 3, 4, 5, 6], [5, 4.2, 3.3, 3.6, 3.0, 3.6, 4.6])*(1+.22*noise(X*.35, Z*.35, 21)); top = np.interp(along, [0, 1, 2, 3, 4, 5, 6], [1.2, .95, .55, 1.15, .5, .85, 1.35])
    reef = SEA_Y+top*(1-(d/wide)**2.4)-.35*np.maximum(d-wide, 0)+.12*noise(X*.8, Z*.8, 22); H = np.where((d < wide*2.2) & (Z > 56), np.maximum(H, reef), H)
    for cx, cz, r, h in [(-36,88,3.6,.7),(-41,99,5.5,1.7),(-49,92,6.5,2.8),(-33,109,3.4,.5),(41,104,5,1.3),(46,88,6,2.4),(56,97,5,1.2)]: H = np.maximum(H, SEA_Y-.5+dome(X, Z, cx, cz, r*1.5, r, h+.5, .2, 2.2))
    H = np.maximum(H, SEA_Y-4); soft = gaussian_filter(H, .8); H = np.where((Z < ZC+.3) & (Z > 1) & (np.abs(X) < HW+.8), np.minimum(soft, .17), soft); return X, Z, H.astype(np.float32), what

def look(a, x, z, order=1): return map_coordinates(a, [(np.asarray(z)-Z0)/SIZE*N-.5, (np.asarray(x)-X0)/SIZE*N-.5], order=order, mode="nearest")
@njit(cache=True)
def _march(H, dx, dy, zlo, zhi, X0, Z0, S, N, eye, sea):
    out = np.empty(len(dx))
    for i in range(len(dx)):
        z = zlo[i]; best, at = 1e9, z; found = False
        while z < zhi[i]:
            x = dx[i]*z; u = min(max((x-X0)/S*N-.5, 0), N-1.001); v = min(max((z-Z0)/S*N-.5, 0), N-1.001); a, b = int(u), int(v); fu, fv = u-a, v-b
            h = (H[b, a]*(1-fu)+H[b, a+1]*fu)*(1-fv)+(H[b+1, a]*(1-fu)+H[b+1, a+1]*fu)*fv; h = max(h, sea); g = eye+dy[i]*z-h
            if g < best: best, at = g, z
            if g <= 0: found = True; break
            z += max(.03, min(.25, g*.5)) if g < 3 else .25
        out[i] = z if found else at
    return out
def march(H, x, y, F, HOR, lo, hi, sea=-99.):
    """Depth at which the line of sight through picture point (x, y) meets the land, looking only between the depths lo and hi."""
    x, y = np.asarray(x, float).ravel(), np.asarray(y, float).ravel(); return _march(np.asarray(H, np.float64), (x-800)/F, (HOR-y)/F, np.broadcast_to(np.asarray(lo, float), x.shape).copy(), np.broadcast_to(np.asarray(hi, float), x.shape).copy(), X0, Z0, SIZE, N, EYE, sea)

@njit(cache=True)
def _view(H, C, px, py, pz, yaw, pitch, W, Hh, f, X0, Z0, S, N, sea):
    im = np.zeros((Hh, W, 3)); cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch)
    for j in range(Hh):
        for i in range(W):
            a, b = (i-W/2)/f, (Hh/2-j)/f; dx = cy*a-sy*sp*b+sy*cp; dy = cp*b+sp; dz = -sy*a-cy*sp*b+cy*cp; n = np.sqrt(dx*dx+dy*dy+dz*dz); dx, dy, dz = dx/n, dy/n, dz/n; t = .2; col = (.93, .9, .88)
            while t < 260:
                x, y, z = px+dx*t, py+dy*t, pz+dz*t; u = min(max((x-X0)/S*N-.5, 0), N-1.001); v = min(max((z-Z0)/S*N-.5, 0), N-1.001); a1, b1 = int(u), int(v); fu, fv = u-a1, v-b1; h = (H[b1, a1]*(1-fu)+H[b1, a1+1]*fu)*(1-fv)+(H[b1+1, a1]*(1-fu)+H[b1+1, a1+1]*fu)*fv
                if y < max(h, sea):
                    if h < sea: col = (.85, .75, .55)
                    else: k = max(.55, 1-t/500); q = C[b1, a1]; col = (q[0]*k, q[1]*k, q[2]*k)
                    break
                t += max(.04, min(1.5, (y-max(h, sea))*.4))
            im[j, i] = col
    return im
def view(H, C, x, y, z, yaw=0., pitch=0., W=640, Hh=360, f=420.): return (np.clip(_view(H.astype(np.float64), C.astype(np.float64), x, y, z, yaw, pitch, W, Hh, f, X0, Z0, SIZE, N, SEA_Y), 0, 1)*255).astype(np.uint8)
