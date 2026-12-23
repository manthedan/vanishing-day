"""The garden seen from above, in metres: x right, z into the picture, the painter's feet at 0, 0. Read off the picture where it can be, invented where it can't."""
from paint import *
HOUSE_Z = 43.5
# picture column -> distance at which the flower border meets the lawn
EDGE = [(780, 27.), (800, 27.3), (830, 24.1), (900, 16.5), (1000, 13.07), (1100, 11.8), (1200, 9.96), (1340, 8.6), (1500, 7.34), (1600, 6.57)]
# round things: centre, radii
BUSH = [((-6.5, 1.8, 10.2), (2.6, 2.25, 3.2)), ((-5.5, .7, 9.0), (1.65, 1.15, 1.7)), ((-6.6, 1.0, 14.0), (1.9, 1.6, 2.2))]
YEW = ((-11.5, 4.6, 26.5), (4.3, 6.4, 3.6)); CURL = ((-6.6, 3.6, 20.6), (1.5, 2.3, 1.2)); KNOLL = ((-8.0, 3.6, 41.6), (2.0, 2.4, 1.4)); ROUND = ((19.2, 9.6, 61), (3.0, 3.4, 3.0))
LIMES = [((x, 3.05, 39.5), (1.62, 1.95, 1.5)) for x in (-8.05, -5.55, -3.2, -.35, 2.5, 5.3, 8.1)]
WOODS = [((6.6, 1.0, 14.6), (2.6, 1.65, 2.2)), ((11.8, 2.0, 20), (3.2, 2.4, 3.2))]
TREEA = ((1.54, 2.05, 14.3), (.66, 1.0, .66)); TREEB = ((3.1, 2.05, 10.04), (.92, .85, .85)); ROSES = ((3.62, .45, 8.95), (.4, .55, .4)); SNOW = ((-2.42, .22, 6.0), (.98, .92, .85))
GATE = ((3.74, 8.54), (4.16, 7.34))
BED = [(-1.12, 8.7), (-.76, 6.97), (-.5, 6.32), (-.28, 5.88), (.13, 5.53), (.5, 5.26), (.88, 5.02), (1.17, 4.88), (1.5, 4.88), (1.78, 4.97), (1.97, 5.45), (2.02, 6.4), (1.86, 7.7), (1.45, 9.1), (.75, 10.2), (-.1, 10.7), (-.8, 10.3), (-1.15, 9.5)]
def edge_line(inset=0.):                                       # the border's front edge as points in the garden
    F, E, HOR = 1600*3.2/(2*2.04), 2., 308.; return [((x-800)/F*z, z) for x, z in EDGE]
# where a visitor may walk: one closed line, clockwise from the south-west corner
WALK = [(-7.2, -11.2), (-7.0, 1.5), (-5.6, 4.6), (-3.95, 6.6), (-3.45, 8.6), (-3.5, 11.), (-4.1, 13.4), (-4.9, 15.3), (-8.3, 16.6), (-9.3, 18.8), (-9.0, 20.8), (-4.6, 21.4), (-3.9, 24.), (-5.2, 27.5), (-9.0, 30.5), (-12.2, 34.5), (-13., 42.6), (12.6, 42.6), (12.6, 31.2), (6.2, 29.6), (1.6, 28.6), (.1, 27.2)] + \
       [(x, z) for x, z in edge_line()[2:]] + [(6.55, 0.), (10.4, -11.2)]
X0, Z0, SIZE = -30., -20., 72.

_g = None
def grid():
    global _g
    if _g is None: g = Map(X0, Z0, SIZE, 720); g.bed = g.shape(BED); g.bed_sd = g.distance(g.bed); g.walk_sd = g.distance(g.shape(WALK)); _g = g
    return _g
def bed_height(X, Z):                                          # top of the flowers
    g = grid(); d = -g.look(g.bed_sd, X, Z); soil = np.clip((8.6-Z)/3.4, 0, 1)*.75; return np.clip((d-soil*.9)/.42, 0, 1)*(.46+.16*np.sin(X*3.1+Z*1.7)+.1*np.sin(X*7.7-Z*5.1))

def ground(p):
    """ground.png: three maps on top of each other. 1: distance to the bed, distance to the sand walk, shade. 2: which way the strokes run (double angle). 3: colour."""
    from scipy.ndimage import gaussian_filter as blur
    from labels import LAWN, FARLAWN, SOIL
    g = grid(); N = g.N; x, y, seen = g.seen(p); xi, yi = np.clip(np.nan_to_num(x), 0, p.W-1).astype(np.float32), np.clip(np.nan_to_num(y), 0, p.H-1).astype(np.float32); kind = cv2.remap(p.cls, xi, yi, cv2.INTER_NEAREST); ok = seen & np.isin(kind, (LAWN, FARLAWN)) & (g.Z < 42) & ~g.bed
    # brush directions: measured on the canvas, laid down on the grass, then carried outwards along the garden's own curves
    im = cv2.cvtColor(p.small, cv2.COLOR_BGR2GRAY).astype(np.float32); a, b = cv2.Scharr(im, cv2.CV_32F, 1, 0), cv2.Scharr(im, cv2.CV_32F, 0, 1); A, D, O = [cv2.GaussianBlur(q, (0, 0), 7) for q in (a*a, b*b, a*b)]; th = .5*np.arctan2(2*O, A-D)+np.pi/2
    c2, s2 = [cv2.remap(q.astype(np.float32), xi, yi, cv2.INTER_LINEAR) for q in (np.cos(2*th), np.sin(2*th))]; t = .5*np.arctan2(s2, c2); z = np.maximum(g.Z, .1); dz = -z*z/(p.eye*p.F)*np.sin(t); dx = (np.cos(t)*z+(xi-800)*dz)/p.F; tm = np.arctan2(dz, dx)
    sd = blur(np.minimum(np.abs(g.walk_sd), 30), 6); gz, gx = np.gradient(sd); ta = np.arctan2(gx, -gz); bd = blur(g.bed_sd, 8); bz, bx = np.gradient(bd); tb = np.arctan2(bx, -bz); wb = np.exp(-np.maximum(g.bed_sd, 0)/3.5); nz = blur(np.random.default_rng(4).normal(size=(N, N)), 40); nz /= nz.std()
    base = [f(2*ta)*(1-wb)+f(2*tb)*wb for f in (np.cos, np.sin)]; w = ok.astype(np.float32); acc = [q*.004 for q in base]; tot = np.full((N, N), .004)
    for s in (3, 10, 28): ws = blur(w, s); acc = [q+blur(f(2*tm)*w, s) for q, f in zip(acc, (np.cos, np.sin))]; tot += ws
    ang = np.arctan2(acc[1], acc[0])+.35*nz*(1-np.clip(blur(w, 6), 0, 1)); d1, d2 = blur(np.cos(ang), 2), blur(np.sin(ang), 2); m = np.hypot(d1, d2)+1e-6
    # colour: his grass where he painted it, more of the same elsewhere, bluer in the shade
    soft = p.small.copy(); mk = np.isin(p.cls, (LAWN, FARLAWN)).astype(np.float32); wgt = cv2.GaussianBlur(mk, (0, 0), 5); soft = np.dstack([cv2.GaussianBlur(p.small[..., i]*mk, (0, 0), 5)/np.maximum(wgt, .02) for i in range(3)]); own = np.dstack([cv2.remap(soft[..., i].astype(np.float32), xi, yi, cv2.INTER_LINEAR) for i in range(3)])
    pal = own[ok]; o = np.argsort(pal.sum(1)); pal = pal[o]; pal = np.array([pal[int(i*(len(pal)-400)/255):int(i*(len(pal)-400)/255)+400].mean(0) for i in range(256)]); n2 = blur(np.random.default_rng(9).normal(size=(N, N)), 14); n2 /= n2.std(); n3 = blur(np.random.default_rng(8).normal(size=(N, N)), 45); n3 /= n3.std()
    shade = np.clip(1-(-g.walk_sd)/1.5, 0, 1)*.7
    for (cx, cz), r in (((-4.9, 5.2), 2.2), ((1.9, 14.9), 1.4), ((3.4, 10.6), 1.6), ((-6.2, 19.2), 3.0), ((-9, 38), 2.2), ((-5.2, 40), 2.0), ((-2.9, 40), 2.0), ((0, 40), 2.), ((2.8, 40), 2.), ((5.6, 40), 2.), ((8.4, 40), 2.), ((6.2, -7.2), 2.6), ((-4.4, -8.2), 2.6), ((0, 1.6), .1)): shade = np.maximum(shade, smooth(1, .45, np.hypot(g.X-cx, (g.Z-cz)*1.2)/r)*.85)
    shade = np.clip(blur(shade, 5)+.12*n2*(shade > .05), 0, 1); R = np.clip(.60+.17*n3+.12*n2-.42*shade, 0, 1); inv = pal[(R*255).astype(int)]; dist, lb = cv2.distanceTransformWithLabels((~ok).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(ok); e = np.zeros((lb.max()+1, 3), np.float32); e[lb[ys, xs]] = np.dstack([blur(np.where(ok, own[..., i], 0), 3)/np.maximum(blur(w, 3), .05) for i in range(3)])[ys, xs]
    near = np.dstack([blur(e[lb][..., i], 6) for i in range(3)]); wt = np.exp(-(dist*SIZE/N/1.8)**1.4)[..., None]; col = np.where(ok[..., None], own, inv*(1-wt)+near*wt); col = np.dstack([blur(col[..., i], 1.5) for i in range(3)])/255
    walk = np.maximum(np.abs(g.Z-41.7)-1.0-.12*np.sin(g.X*.9), np.abs(g.X)-13.5); g.write(p, [enc(-g.bed_sd, -4, 4)/255, enc(-walk, -4, 4)/255, shade], [enc(d1/m, -1, 1)/255, enc(d2/m, -1, 1)/255, 0*shade], [col[..., 2], col[..., 1], col[..., 0]])
    cv2.imwrite(f"{p.build}/ground_look.png", cv2.flip(np.hstack([enc(col), np.dstack([enc(shade), enc(d2/m, -1, 1), enc(d1/m, -1, 1)])]), 0))
def scene():
    r = lambda q: [[round(float(v), 3) for v in np.ravel(i)] for i in q]
    return dict(walk=r(WALK), bed=r(BED), edge=r(edge_line()), map=[X0, Z0, SIZE], houseZ=HOUSE_Z, bush=r([np.r_[c, q] for c, q in BUSH]), limes=r([np.r_[c, q] for c, q in LIMES]), woods=r([np.r_[c, q] for c, q in WOODS]), **{k: r([np.r_[v[0], v[1]]])[0] for k, v in dict(yew=YEW, curl=CURL, knoll=KNOLL, round=ROUND, treeA=TREEA, treeB=TREEB, roses=ROSES, snow=SNOW).items()}, gate=r(GATE))
