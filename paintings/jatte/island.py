"""The island beyond the picture: where the other trees stand, where their shade falls, and who else came out this Sunday. Writes map.png (red: shade, green: sand) and returns the lists world.js builds from."""
import numpy as np, cv2; import land; from land import ss
X0, Z0, W, H, RES = -32., -64., 96., 128., .125
SUN = np.array([-.80, .52, -.30]); SUN /= np.linalg.norm(SUN); FALL = np.array([-SUN[0], -SUN[2]])/SUN[1]                   # low in the west: shade falls to the right and a little away
# trunks: x, z, height of the crown's middle, radius of the crown, lean
TREES = [(-3.75, 1.9, 5.0, 2.7, .10), (-3.55, -3.2, 5.4, 2.8, -.12), (3.9, -2.4, 5.6, 2.5, .1), (7.6, 1.4, 5.8, 2.6, -.1), (.9, -7.6, 5.2, 2.3, .16), (6.6, -7.4, 6.0, 2.8, 0), (-2.0, -14.8, 5.6, 2.7, -.1), (3.6, -15.2, 5.2, 2.4, .1), (10.2, -13.0, 6.2, 3.0, .05), (12.2, -4.6, 6.2, 3.0, -.08), (.4, -23.0, 5.8, 2.8, .1), (7.4, -22.4, 5.6, 2.6, -.14), (-3.4, -30.5, 5.6, 2.8, .1), (4.2, -31.5, 6.0, 2.9, 0), (11.6, -28.0, 6.2, 3.0, .1), (9.6, 5.6, 6.0, 2.7, .08), (11.8, 11.6, 6.0, 2.6, 0),
         (-3.0, 33.0, 6.2, 2.7, .1), (4.4, 31.0, 6.0, 2.8, -.1), (1.2, 40.0, 6.4, 3.0, .05), (-1.0, 50.0, 6.4, 3.0, 0), (6.0, 52.0, 6.6, 3.2, .1), (2.2, 62.0, 6.6, 3.2, 0), (9.6, 61.0, 6.6, 3.2, 0)]
# leaves of the painter's own trees, in lumps: centre, half sizes, tone (0 deep shade, 1 full sun)
LEAVES = [(-1.95, 3.35, 9.1, 1.25, 1.55, 1.1, .8), (-2.75, 3.3, 9.0, .8, 1.2, .9, .9), (-1.35, 3.6, 9.4, 1.0, 1.35, 1.0, .5), (-1.9, 5.4, 9.3, 2.0, 1.6, 1.9, .8), (-1.3, 6.8, 9.6, 1.4, 1.1, 1.3, .9), (-3.7, 4.5, 9.6, .95, .75, .9, .95), (-.15, 4.7, 9.0, .8, .62, .8, .35), (-3.0, 6.7, 9.3, 1.0, .8, .9, .95), (-.4, 5.9, 10.4, .95, .7, .9, .5), (-2.5, 2.55, 9.5, .55, .42, .5, .6), (-1.1, 2.75, 10.0, .5, .36, .5, .4),
          (-.8, 4.6, 27.6, 2.2, 1.9, 1.9, .35), (.9, 4.9, 27.6, 2.1, 2.0, 1.9, .3), (.1, 6.8, 27.8, 2.3, 1.7, 2.0, .6), (2.0, 4.4, 17.2, 1.3, 1.3, 1.3, .5), (3.1, 5.6, 17.4, 1.7, 1.5, 1.6, .7), (1.2, 6.2, 17.0, 1.6, 1.4, 1.5, .8), (2.2, 7.4, 17.3, 1.5, 1.1, 1.4, .9), (4.0, 5.6, 25.5, 2.0, 1.9, 1.9, .4), (5.4, 6.6, 27.0, 2.2, 1.9, 2.0, .6), (7.3, 6.0, 43.7, 2.6, 2.6, 2.4, .5), (7.4, 8.4, 43.9, 2.2, 1.8, 2.0, .8)]
def wood_edge(z): """How far right one can go before the wood closes."""; z = np.asarray(z, float); return np.interp(z, [-60, -40, -20, 0, 8, 14, 18.5, 20.4, 23, 30, 45, 60, 80], [15, 17.5, 18.5, 18.5, 17.5, 14.5, 11.0, 5.6, 4.9, 6.6, 9.8, 13, 16])
# who else is here: a figure from the picture, where, which way it is turned, mirrored or not, size, turn of hue
MORE = [("man", 8.7, -10.9, 2.5, 1, .93, 0.), ("nurse", -2.0, -6.4, 2.6, 1, 1., 3.6), ("old", -1.0, -6.8, 2.9, 1, 1., 0.), ("oldshade", -1.0, -6.8, 2.9, 1, 1., 5.4), ("recliner", 7.4, -5.0, 2.2, -1, 1., 4.0), ("tophat2", 6.2, -3.4, 2.4, 1, 1.05, 0.), ("violet", 2.0, -11.6, 3.5, 1, 1., 5.2), ("blueshade", 2.0, -11.6, 3.5, 1, 1., 1.9), ("bouquet", 3.0, -11.9, 3.2, 1, 1., 1.0),
        ("soldiers", -.9, -18.6, .5, 1, 1.03, 0.), ("trumpet", 9.0, -9.6, 2.7, 1, 1., 4.4), ("angler", -3.5, -11.6, 2.9, 1, 1., 3.4), ("dame", 5.4, -18.6, 2.5, -1, .96, 2.7), ("sitters", 9.8, -17.6, 2.6, 1, 1., 1.2), ("stroller", -2.2, -24.0, .4, -1, 1., 0.), ("pair", 3.0, -26.0, 3.3, 1, 1., 2.0), ("lady", 7.0, -27.6, 2.2, -1, 1., 4.2), ("redshade", 7.0, -27.6, 2.2, -1, 1., .6), ("pug", 7.9, -27.0, 2.0, 1, 1.1, 0.), ("dog", 1.2, -15.4, 2.0, -1, 1., 0.),
        ("walker", 14.0, -9.0, 2.2, 1, 1., 1.0), ("sewer", 10.8, 1.6, 2.9, 1, 1., 1.0), ("tophat", 9.6, 1.4, 3.2, -1, 1., 0.), ("parasolgirl", 13.6, 6.2, 2.5, 1, 1., 1.4), ("violet", 4.15, 8.75, -.35, 1, 1., .5), ("recliner", 1.6, 45.0, -.4, -1, 1., 2.2), ("walker", 3.4, 37.0, .2, -1, 1., 2.0), ("soldiers", 5.2, 46.5, 2.8, 1, 1.0, 0.)]
def plan(cls):
    nx, nz = int(W/RES), int(H/RES); xx, zz = np.meshgrid(X0+(np.arange(nx)+.5)*RES, Z0+(np.arange(nz)+.5)*RES); rng = np.random.default_rng(5)
    def noise(s, seed): g = np.random.default_rng(seed).random((int(H/s)+3, int(W/s)+3)).astype(np.float32); return cv2.resize(g, (int(g.shape[1]*s/RES), int(g.shape[0]*s/RES)), interpolation=cv2.INTER_CUBIC)[:nz, :nx]
    n = noise(1.6, 1)*.6+noise(.6, 2)*.4; sh = np.zeros((nz, nx)); add = lambda v: np.maximum(sh, v, out=sh)
    def blob(cx, cz, a, b, ang, soft=.3): u, v = xx-cx, zz-cz; p, q = u*np.cos(ang)+v*np.sin(ang), -u*np.sin(ang)+v*np.cos(ang); add(1-ss(1-soft, 1+soft, np.hypot(p/a, q/b)+(n-.5)*.7))
    ang = np.arctan2(FALL[1], FALL[0])
    for x, z, h, r, _ in TREES:
        blob(x+FALL[0]*h, z+FALL[1]*h, r*1.55, r*1.0, ang)
        for t in np.linspace(0, 1, 14): blob(x+FALL[0]*h*t*.8, z+FALL[1]*h*t*.8, .35, .17, ang, .2)
    for name, x, z, yaw, m, s, _ in MORE: tall = .9 if name in ("recliner", "violet", "old", "sitters", "pair", "tophat2", "sewer", "tophat", "loungers", "parasolgirl", "bouquet") else .45 if "dog" in name or name == "pug" else 0 if "shade" in name else 1.6; [blob(x+FALL[0]*tall*t, z+FALL[1]*tall*t, .34*(1.4-t), .22*(1.4-t), ang, .25) for t in np.linspace(.1, 1, 7) if tall]
    blob(xx.max(), 0, 1, 1, 0); add(ss(-1.2, 1.6, xx-wood_edge(zz)+(n-.5)*2.5))                                                 # the floor of the wood
    s = xx-land.shore(zz); sand = (1-ss(.35, .9, s+(n-.5)*.9))*(s > -.6)
    # the painter's own lawn, and what it says about the ground just beside it
    y = land.HOR+land.EYE/np.maximum(zz, .1)*land.F; near = zz > 3.42; half = (785-16)/land.F*zz; cx = np.clip(xx, -half, half); px = np.clip(800+cx/np.maximum(zz, .1)*land.F, 16, 1583).astype(int); py = np.clip(y, 0, cls.shape[0]-14).astype(int); k = cls[py, px]
    ok = near & np.isin(k, (8, 9, 10, 15)); own = np.where((k == 9) | (k == 15), 1., 0.); reach = np.where(ok, 1-ss(.0, 4.5, np.abs(xx)-half+(n-.5)*3), 0); sh = sh*(1-reach)+own*reach; sand = np.where(ok & (np.abs(xx) < half), k == 10, sand)
    front = (1-ss(3.4, 4.4, np.abs(zz-2.6)+(n-.5)*1.4))*(1-ss(6, 9, np.abs(xx+.5)+(n-.5)*3)); sh = np.where(near, sh, np.maximum(sh, front))
    im = np.dstack([np.zeros_like(sh), sand, sh]); im = cv2.GaussianBlur((im*255).clip(0, 255).astype(np.uint8), (0, 0), 1.2); return im
def leaves():
    L = list(LEAVES); rng = np.random.default_rng(11)
    for x, z, h, r, lean in TREES:
        x2 = x+lean*h*.8
        for dx, dy, dz, k, t in [(0, 0, 0, .86, .5), (-.58, -.16, .2, .60, .85), (.55, -.12, -.28, .64, .3), (.1, .52, .12, .62, .9), (-.05, -.25, -.55, .55, .55)]: L.append((x2+dx*r, h+dy*r, z+dz*r, r*k, r*k*.86, r*k, t))
        for i in range(4): a = i*1.57+rng.uniform(0, 1.4); u = rng.uniform(-.55, .75); q = np.sqrt(1-u*u)*.92; k = rng.uniform(.22, .36); L.append((x2+np.cos(a)*q*r, h+u*r*.95, z+np.sin(a)*q*r, r*k*1.2, r*k*.85, r*k*1.1, .9 if np.cos(a) < 0 else .35))
    for z in np.arange(-46, 64, 2.6):                                                                                   # the wood, closed down to the ground
        e = float(wood_edge(z))
        for i, dx in enumerate((1.2, 3.6)): L.append((e+dx+rng.uniform(-.5, .5)+.6*(18.5 < z < 22), 1.5+i*.5+rng.uniform(-.2, .2), z+rng.uniform(-.7, .7), 1.55, 2.0+i*.4, 1.7, .12+.25*rng.random()))
        L.append((e+2.0+rng.uniform(-.6, .6), 4.6+rng.uniform(-.4, .6), z+rng.uniform(-.7, .7), 2.0, 1.9, 1.9, .35+.4*rng.random())); L.append((e+3.6, 7.0+rng.uniform(-.5, .8), z, 2.4, 1.9, 2.1, .5+.4*rng.random()))
    for x in np.arange(5.6, 14, 2.1): L.append((x, 1.6, 21.9+rng.uniform(-.2, .3), 1.5, 2.1, 1.2, .1)); L.append((x+.6, 4.8, 22.3, 1.9, 1.9, 1.5, .4)); L.append((x+.3, 7.2, 22.8, 2.0, 1.7, 1.7, .7))   # its corner, as in the picture
    for x in np.arange(-3, 22, 3.6): L.append((x, 2.2, -49+rng.uniform(-1.5, 1.5), 2.4, 2.9, 2.2, .2)); L.append((x+1, 6.0, -50, 2.8, 2.6, 2.4, .6))
    for i in range(26): z = 84+rng.uniform(0, 110); x = float(land.shore(z))+3+rng.uniform(0, 26); r = 3.6+z*.018; L.append((x, r*.85, z, r*1.1, r, r, .3+.5*rng.random()))
    for i in range(22): z = -66-rng.uniform(0, 80); x = -4+rng.uniform(0, 34); r = 4.2; L.append((x, 4.6, z, r*1.1, r, r, .3+.5*rng.random()))
    for i in range(30):                                                                                                 # the bank of Asnieres, west of the bathers
        v = rng.uniform(-60, 130); u = -26-rng.uniform(0, 60)-max(v, 0)*.3; x, z = land.world2(u, v); r = 2.4+rng.random()*2.2; L.append((float(x), .4+r*.8, float(z), r*1.25, r, r*1.1, .4+.5*rng.random())); L.append((float(x)+rng.uniform(-3, 3), .2+r*.5, float(z)+rng.uniform(-3, 3), r*1.1, r*.7, r, .3+.5*rng.random()))
    for u, y, v, a, b, t in [(-16.5, 4.8, 62, 1.5, 4.6, .6), (-18.6, 3.2, 62.5, 2.2, 2.6, .7), (-21, 2.8, 62, 2.2, 2.0, .7), (-14.6, 2.4, 63, 1.0, 1.8, .5), (-13.0, 2.9, 62, 1.0, 3.0, .6), (25, 4, 112, 3.6, 5.5, .5), (30, 6, 114, 4.6, 7, .5), (36, 6.5, 113, 5, 8.6, .6), (40.5, 7.6, 111, 3.8, 9.6, .7), (44.5, 6.4, 112, 4.6, 8.8, .5), (50, 5, 113, 5, 7.4, .5), (57, 3.4, 114, 5, 5, .6), (64, 2.6, 114, 5, 4, .5)]: x, z = land.world2(u, v); L.append((float(x), y, float(z), a, b, a, t))
    return [[round(q, 2) for q in l] for l in L]
if __name__ == "__main__":
    import pickle; s = pickle.load(open("build/stage1.pkl", "rb")); im = plan(s["cls"]); cv2.imwrite("build/map.png", im[::-1]); print(len(leaves()))
