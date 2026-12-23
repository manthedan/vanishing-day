"""People, modelled roughly as swellings of cloth and flesh, so that strokes can be laid on them all the way round. A figure is a list of parts:
(name, a, b, ra, rb, squash) = a round cone from a to b with radii ra, rb; squash = (sx, sy, sz) scales space first, for flat or wide shapes. Metres, world directions, own origin."""
import numpy as np
A = lambda *v: np.array(v, float)

def sdf(part, P):
    _, a, b, ra, rb, sq = part; s = np.array(sq, float); a, b, P = np.array(a)/s, np.array(b)/s, P/s; ab = b-a; L2 = ab@ab; t = np.clip(((P-a)@ab)/L2, 0, 1) if L2 > 1e-9 else np.zeros(len(P)); return (np.linalg.norm(P-a-t[:, None]*ab, axis=1)-(ra+(rb-ra)*t))*s.min()
def whole(parts, P): d = np.stack([sdf(p, P) for p in parts]); return d.min(0), d.argmin(0)
def normal(parts, P, e=.004): g = np.stack([whole(parts, P+np.eye(3)[i]*e)[0]-whole(parts, P-np.eye(3)[i]*e)[0] for i in range(3)], 1); return g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
def trace(parts, o, d, far=9., n=70):
    """Sphere tracing along rays o + d t. Returns distance (far if missed) and part index."""
    d = d/np.linalg.norm(d, axis=1, keepdims=True); t = np.zeros(len(d))+.5; k = np.zeros(len(d), int); live = np.ones(len(d), bool)
    for _ in range(n): r, i = whole(parts, o+d*t[:, None]); k = np.where(live, i, k); t = np.where(live, t+np.maximum(r, 0)*.8, t); live &= (r > .002) & (t < far)
    return np.where(t < far, t, far), k
def skin_points(parts, per, seed=3):
    """Points spread evenly over the outside of the whole figure: position, normal, part. per: strokes per square metre, a number or {name: number}."""
    rng = np.random.default_rng(seed); out = []
    for i, p in enumerate(parts):
        name, a, b, ra, rb, sq = p; s = np.array(sq, float); a, b = np.array(a)/s, np.array(b)/s; L = np.linalg.norm(b-a); area = 2*np.pi*(ra+rb)/2*L+2*np.pi*(ra**2+rb**2); n = int(area*s.mean()**2*(per if np.isscalar(per) else per.get(name, per["*"]))*1.7); v = rng.normal(size=(n, 3)); v /= np.linalg.norm(v, axis=1, keepdims=True)
        w = np.array([2*np.pi*ra**2, 2*np.pi*(ra+rb)/2*L, 2*np.pi*rb**2]); c = rng.choice(3, n, p=w/w.sum()); ax = (b-a)/L if L > 1e-6 else A(0, 1, 0); vp = v-(v@ax)[:, None]*ax; vp /= np.maximum(np.linalg.norm(vp, axis=1, keepdims=True), 1e-9); t = rng.random(n)
        va = np.where(((v@ax) > 0)[:, None], v-2*(v@ax)[:, None]*ax, v); P = np.where((c == 0)[:, None], a+va*ra, np.where((c == 1)[:, None], a+(b-a)*t[:, None]+vp*(ra+(rb-ra)*t)[:, None], b-va*rb))*s
        d, k = whole(parts, P); ok = (d > -.006); out.append((P[ok], np.full(ok.sum(), i)))
    P = np.vstack([o[0] for o in out]); K = np.concatenate([o[1] for o in out]); N = normal(parts, P); d, _ = whole(parts, P); return P-N*d[:, None], N, K

O = (1, 1, 1)
def edma(at):
    """Edma on the end of the parapet, turned towards us, looking down. at(px, py, z) -> world point. z chosen so that she sits, leans and drapes as in the picture."""
    q = lambda x, y, z: tuple(float(v) for v in at(x, y, z)); hem = lambda x, y, z: q(x, y, z)
    return [("face", q(1353, 402, 3.86), q(1352, 426, 3.835), .092, .062, O), ("hair", q(1352, 372, 3.90), q(1362, 377, 3.945), .098, .098, O), ("hair", q(1384, 400, 3.98), q(1396, 432, 3.99), .062, .045, O), ("skin", q(1366, 430, 3.93), q(1370, 458, 3.95), .046, .056, O),
        ("shawl", q(1318, 486, 3.95), q(1408, 484, 3.97), .088, .088, (1, 1, .95)), ("shawl", q(1362, 498, 3.93), q(1366, 520, 3.91), .135, .115, (1.05, 1, .85)), ("dress", q(1366, 520, 3.95), q(1366, 610, 3.98), .125, .135, (1.05, 1, .8)),
        ("sleeve", q(1306, 505, 3.92), q(1300, 566, 3.93), .056, .046, O), ("cuff", q(1300, 566, 3.93), q(1289, 628, 3.95), .044, .034, O), ("hand", q(1287, 634, 3.95), q(1280, 643, 3.93), .032, .026, O),
        ("sleeve", q(1424, 505, 3.96), q(1420, 552, 3.88), .058, .054, O), ("sleeve", q(1420, 552, 3.88), q(1394, 535, 3.80), .050, .038, O), ("hand", q(1386, 528, 3.79), q(1372, 522, 3.775), .036, .032, O),
        ("skirt", q(1362, 604, 3.95), q(1440, 610, 3.76), .150, .130, (1, .9, 1)), ("skirt", q(1372, 620, 3.98), q(1462, 640, 3.86), .120, .125, (1, .9, 1)),
        ("skirt", q(1452, 632, 3.76), q(1492, 740, 3.74), .135, .215, O), ("skirt", q(1478, 660, 3.80), q(1545, 752, 3.80), .13, .20, O), ("flounce", q(1488, 730, 3.74), q(1505, 772, 3.73), .20, .225, (1.05, 1, .85)), ("flounce", q(1540, 750, 3.80), q(1562, 778, 3.80), .19, .19, (1.05, 1, .85)), ("shoe", q(1452, 786, 3.62), q(1472, 792, 3.68), .028, .03, O)]
def berthe(g=.09):
    """Berthe on a low box at (0, 0), her eye where the picture was seen from: (0, 1, 0). Dark walking dress, white collar, straw hat."""
    y = lambda v: v
    return [("face", (0, .985, -.055), (0, .945, -.035), .083, .058, O), ("hair", (0, 1.02, -.10), (0, .97, -.135), .088, .078, O), ("hat", (0, 1.095, -.075), (0, 1.115, -.08), .150, .10, (1, .28, 1.05)), ("hat", (0, 1.115, -.075), (0, 1.15, -.075), .082, .07, (1, .9, 1)), ("skin", (0, .92, -.09), (0, .85, -.10), .044, .05, O), ("collar", (0, .845, -.095), (0, .835, -.095), .082, .085, (1.15, .7, 1)),
        ("dress", (-.115, .775, -.10), (.115, .775, -.10), .078, .078, O), ("dress", (0, .76, -.10), (0, .55, -.12), .125, .105, (1.1, 1, .85)), ("dress", (0, .52, -.12), (0, .42, -.12), .115, .16, (1.1, 1, 1)),
        ("dress", (.155, .765, -.09), (.215, .60, .03), .056, .046, O), ("arm", (.215, .60, .03), (.16, .70, .24), .044, .034, O), ("palm", (.155, .71, .265), (.145, .725, .30), .03, .025, O),
        ("dress", (-.155, .765, -.09), (-.215, .57, .0), .056, .046, O), ("dress", (-.215, .57, .0), (-.13, .545, .19), .044, .034, O), ("hand", (-.12, .545, .21), (-.105, .55, .24), .03, .026, O),
        ("skirt", (-.07, .39, -.08), (-.10, .37, .26), .135, .10, O), ("skirt", (.07, .39, -.08), (.09, .37, .27), .135, .10, O), ("skirt", (0, .36, .10), (0, .20, .22), .20, .27, (1.15, 1, 1)), ("skirt", (0, .22, -.12), (0, .16, -.12), .27, .30, (1.1, .8, 1)), ("skirt", (0, .18, .14), (.02, .13, .20), .30, .31, (1.1, .5, 1.05))]
def walker():
    """A townswoman in a dark dress, apron and white cap. Feet at (0, 0, 0), facing +z."""
    return [("face", (0, 1.50, .02), (0, 1.46, .035), .088, .07, O), ("cap", (0, 1.555, -.03), (0, 1.52, -.075), .102, .092, O), ("collar", (0, 1.36, 0), (0, 1.33, 0), .10, .13, (1.2, .6, 1)), ("dress", (0, 1.26, 0), (0, 1.02, 0), .165, .125, (1.12, 1, .8)), ("skirt", (0, .98, 0), (0, .28, -.02), .15, .285, O), ("skirt", (0, .28, -.02), (0, .16, -.03), .285, .30, (1, .55, 1)), ("dress", (.19, 1.28, 0), (.225, .98, .06), .058, .045, O), ("dress", (.225, .98, .06), (.10, .93, .19), .044, .036, O), ("dress", (-.19, 1.28, 0), (-.235, 1.0, .03), .058, .045, O), ("dress", (-.235, 1.0, .03), (-.25, .76, .08), .044, .036, O), ("apron", (0, .95, .06), (0, .42, .13), .10, .17, (1, 1, .9))]

def cap(q, n=26):
    """A parasol: q = [centre of the rim x, y, z, axis x, y, z, radius, depth]. Points on the dome: position, how far out (0 top, 1 rim), angle."""
    c, a, R, h = np.array(q[:3]), np.array(q[3:6], float), q[6], q[7]; a = a/np.linalg.norm(a); u = np.cross(a, [0, 1, .3]); u /= np.linalg.norm(u); v = np.cross(a, u); r, f = np.meshgrid(np.sqrt((np.arange(n)+.5)/n), np.arange(4*n)/(4*n)*2*np.pi); r, f = np.append(r.ravel(), np.ones(4*n)), np.append(f.ravel(), np.arange(4*n)/(4*n)*2*np.pi)
    return c+a*(h*(1-r**2))[:, None]+(R*r)[:, None]*(np.cos(f)[:, None]*u+np.sin(f)[:, None]*v), r, f
