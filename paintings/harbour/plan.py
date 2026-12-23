"""The harbour seen from above: where water ends and stone begins, how high the ground lies. World metres, x right, z into the picture, painter at (0, 0).
Everything here was read off the picture: water lies 4 m below the painter's eye, so a waterline at row y is 4 F / (y - HOR) metres away."""
import numpy as np
F, HOR, EYE, SEA = 1600*3.2/3.6, 467., 1.0, -3.0
U = np.array([.574, .819]); N = np.array([.819, -.574])                # along the near parapet (away from us), and across it, onto the land
W0 = np.array([1.364, 4.0]); T_END = .32                               # a point of the parapet's water edge (by Edma's hand); the parapet ends here, just past it
THICK = .46
near = lambda t: tuple(W0+U*t)
# The water, clockwise from the head of the basin. Third number: 0 = a wall from here to the next point, else the width of the slope that comes down to the water.
WATER = [(*near(-45), 0), (*near(.5), 1.2), (2.3, 5.8, 2.2), (4.2, 10, 3.5), (8, 20, 4.5), (12.3, 31, 5), (16, 44, 5.5), (18.4, 54, 5.5), (19.6, 74.8, 0), (6.15, 72.9, 0), (10.5, 90, 0), (11.5, 112, 0), (14, 158, 3), (34, 172, 6), (62, 166, 8), (92, 140, 9), (118, 84, 9), (128, 10, 9), (122, -80, 9), (124, -160, 0),
         (420, -160, 0), (420, 420, 0), (-20, 420, 0), (-21, 330, 3), (-30, 247, 2), (-28.9, 158, 0), (-31.3, 95, 0), (-32.9, 78, 7), (-33.7, 60, 4), (-32.4, 50, 0), (-31, 40, 0), (-30.5, 20, 0), (-30.5, 0, 0), (-31, -18, 0), (-30, -27, 0)]
# Height of the land at a few places; the rest is blended between them.
LAND = [(0, 0, .09), (3, 3, .09), (1, -4, .09), (5, 6, .06), (-4, -8, .05), (9, 0, .1), (-9, -13, -.05), (-20, -34, -.2), (8, 12, .0), (15, 24, -.12), (19, 34, -.3), (24, 46, -.6), (26, 56, -.8), (30, 60, -.95), (40, 58, -.8), (22, 66, -.5), (14, 76, -.5), (22, 78, -.5), (13, 92, -.5), (14, 112, -.45), (30, 95, -.2), (30, 115, 0), (50, 120, .1), (18, 150, -.8), (45, 155, -.9), (60, 80, .3), (80, 40, .6), (40, 20, .7), (30, -20, .9), (90, -40, 1.2), (0, -40, .5), (20, -70, 1.6), (-20, -60, .8), (100, 100, -.5),
        (-32, 95, -1.2), (-33, 120, -1.1), (-30, 160, -1.0), (-34, 78, -1.2), (-37, 66, -1.0), (-32, 50, -.8), (-32, 25, -.6), (-32, 5, -.6), (-33, -15, -.6), (-32, -30, -.4), (-42, 100, -.05), (-43, 130, .0), (-43, 160, .0), (-43, 75, -.05), (-43, 50, -.05), (-43, 20, 0), (-43, -10, 0), (-43, -35, .1), (-60, 0, .15), (-60, 60, .15), (-60, 120, .2), (-90, 10, 1.0), (-90, 90, 1.0), (-90, -50, 1.4), (-90, 170, .6), (-45, 220, 0)]
WP = np.array([w[:2] for w in WATER]); WT = np.array([w[2] for w in WATER], float); LA = np.array(LAND, float)

def shore(x, z):
    """Signed distance to the water's edge (positive on land), and how wide the slope is at the nearest piece of shore."""
    x, z = np.asarray(x, float), np.asarray(z, float); sh = x.shape; x, z = x.ravel(), z.ravel(); best = np.full(x.shape, 1e9); wid = np.zeros_like(x); inside = np.zeros(x.shape, bool)
    for i in range(len(WP)):
        (ax, az), (bx, bz) = WP[i], WP[(i+1) % len(WP)]; dx, dz = bx-ax, bz-az; t = np.clip(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz), 0, 1); d = np.hypot(x-ax-t*dx, z-az-t*dz); w = WT[i]*(1-t)+WT[(i+1) % len(WP)]*t if WT[i] > 0 and WT[(i+1) % len(WP)] > 0 else WT[i]
        m = d < best; best[m] = d[m]; wid = np.where(m, w, wid); hit = ((az > z) != (bz > z)); inside ^= hit & (x < ax+(z-az)/np.where(dz == 0, 1e-9, dz)*dx)
    return np.where(inside, -best, best).reshape(sh), wid.reshape(sh)
def land(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float); w = v = 0
    for a, b, h in LA: q = 1/((x-a)**2+(z-b)**2+.6)**1.6; w = w+q; v = v+q*h
    return v/w
def top(z): z = np.asarray(z, float); return .485-.165*np.exp(-np.maximum(np.abs(z-1.95)-.55, 0)**2/.35)          # the parapet's top: worn down where people climb over, level by Edma
def height(x, z, wall=True):
    """The surface a line of sight meets: water, slope, ground, parapet."""
    x, z = np.asarray(x, float), np.asarray(z, float); s, w = shore(x, z); g = land(x, z); k = np.clip(s/np.maximum(w, .05), 0, 1); h = np.where(s < 0, SEA, np.where(w > 0, SEA+(g-SEA)*(k*k*(3-2*k)*.35+.65*np.sin(k*np.pi/2)), g))
    if wall: t = (x-W0[0])*U[0]+(z-W0[1])*U[1]; d = (x-W0[0])*N[0]+(z-W0[1])*N[1]; on = (d >= 0) & (d < THICK) & (t < T_END) & (t > -45); h = np.where(on, np.maximum(h, top(z)), h)
    return h
def march(dx, dy, near=2.03, far=700., step=1.012):
    """How far each line of sight (slopes dx, dy per metre of depth, from the painter's eye) goes before it meets height()."""
    n = len(dx); z = np.full(n, far); z0 = np.full(n, near); todo = np.arange(n); q = near
    while q < far and len(todo):
        hit = EYE+dy[todo]*q <= height(dx[todo]*q, np.full(len(todo), q)); i = todo[hit]; z[i] = q; z0[i] = q/step; todo = todo[~hit]; q *= step
    i = np.where(z < far)[0]; a, b = z0[i], z[i]
    for _ in range(9): m = (a+b)/2; hit = EYE+dy[i]*m <= height(dx[i]*m, m); b = np.where(hit, m, b); a = np.where(hit, a, m)
    z[i] = b; return z
