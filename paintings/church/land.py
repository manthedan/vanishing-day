"""The lie of the land and the church itself. Everything is in the world's metres; painted corners are given as (picture x, picture y, depth), so the lean and the
buckling are Van Gogh's own. What he couldn't see is built on the church's own axes: u across (right), v away along the nave, h up."""
import numpy as np, zlib
F, HOR, EYE = 1600*3.2/(2*1.42), 1530., 1.6
A0 = np.radians(33.); R, A, C = np.array([np.cos(A0), -np.sin(A0)]), np.array([np.sin(A0), np.cos(A0)]), np.array([3.46, 30.7])
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
def smax(a, b, k): h = np.maximum(k-np.abs(a-b), 0)/k; return np.maximum(a, b)+h*h*k*.25
def smin(a, b, k): return -smax(-a, -b, k)
def height(x, z):                                               # the same formula is in world.js, twice: keep the three alike
    x, z = np.asarray(x, float), np.asarray(z, float)
    d = 2.5*ss(3., 6.5, -x); s = smin(smax(.27*(z-7.4-d), 0., .4), 3.4, .5)
    return s + 1.7*ss(8., 13., -x)*ss(20., 33., z) + 1.5*ss(5.5, 11., x)*ss(15., 28., z) + .9*ss(17., 26., x)*ss(36., 54., z) + 1.2*ss(34., 56., z) + 2.6*ss(56., 88., z) - 8.*ss(6., 66., -z) + .25*np.sin(x*.16+1.)*np.sin(z*.13)*ss(24., 40., np.hypot(x, z))

V, BEND, FACES, LINES = {}, {}, [], []
def at(px, py, z): return np.array([(px-800)/F*z, EYE+(HOR-py)/F*z, z])
def seen(P): P = np.asarray(P, float); return np.stack([800+P[..., 0]/P[..., 2]*F, HOR-(P[..., 1]-EYE)/P[..., 2]*F], -1)
def loc(u, v, h): q = C+u*R+v*A; return np.array([q[0], h, q[1]])
def uv(P): q = np.array([P[0], P[2]])-C; return q@R, q@A
def pts(**k):
    for n, p in k.items(): V[n] = at(*p)
def inv(**k):
    for n, p in k.items(): V[n] = loc(*p)
def bend(a, b, *p): BEND[(a, b)] = p
def rnd(*n): return np.random.default_rng(zlib.crc32("|".join(sorted(n)).encode()))
def edge(a, b, t, wob=1.):
    """The curve from corner a to corner b. Where the painting shows it, through the painted points; elsewhere it wanders a little, always the same way."""
    if (b, a) in BEND: return edge(b, a, 1-t, wob)
    P, Q = V[a], V[b]; t = np.asarray(t, float)
    if a == b: return np.repeat(P[None], len(t), 0)
    if (a, b) in BEND:
        q = [np.append(seen(P), P[2]), *[np.array([x, y, np.nan]) for x, y in BEND[(a, b)]], np.append(seen(Q), Q[2])]; d = np.r_[0, np.cumsum([np.hypot(*(q[i+1]-q[i])[:2]) for i in range(len(q)-1)])]; d /= d[-1]
        for i in range(1, len(q)-1): q[i][2] = P[2]+(Q[2]-P[2])*d[i]
        q = np.array(q); from_ = np.stack([np.interp(t, d, q[:, k]) for k in range(3)], -1)
        if len(q) > 3:                                          # round off the corners of the polyline
            from scipy.interpolate import PchipInterpolator; from_ = np.stack([PchipInterpolator(d, q[:, k])(t) for k in range(3)], -1)
        return np.stack([at(*p) for p in from_])
    ka, kb = [n if "." not in n else "%.1f %.1f %.1f" % tuple(np.round(V[n], 1)+0.) for n in (a, b)]                       # pieces of a cottage that share an edge share its wobble
    flip = ka > kb; s = 1-t if flip else t; r = rnd(ka, kb); L = np.linalg.norm(Q-P); amp = min(.028*L, .26)*wob; e = np.sin(np.pi*s); D = r.normal(size=3)*[.8, 1., .8]; D2 = r.normal(size=3)*[.8, 1., .8]
    return P+(Q-P)*t[:, None]+amp*(e[:, None]*D*.8+(np.sin(2*np.pi*s)*.6)[:, None]*D2)
def flat(q): q = np.array(q, float); return q if q.ndim == 2 else np.array([[q[0], q[3]], [q[2], q[3]], [q[2], q[1]], [q[0], q[1]]])
def reps(P, src, fine=50.):
    """How often a piece of painting must repeat over a face to keep his strokes at their own size: fine = painting pixels to the metre."""
    q = flat(src); w, h = np.linalg.norm(q[1]-q[0]), np.linalg.norm(q[3]-q[0]); P = [np.array(p, float) for p in P]; return max(1, int(round(np.linalg.norm(P[1]-P[0])*fine/w))), max(1, int(round(np.linalg.norm(P[3]-P[0])*fine/h)))
def face(name, a, b, c, d, src=None, rep=(1, 1), way=(0, 1), kind=12, shade=1., cell=.55, skirt=0., per=1., flip=False, wob=1., patch=None, fine=62.):
    """A four-sided piece of skin: a bottom left, b bottom right, c top right, d top left as seen from outside (c = d makes a point). src: the part of the painting it is
    painted with, as a box (x0, y0, x1, y1) or four corners in the same order, or None for its own place in the painting. rep: how often it repeats, every other time mirrored.
    A plain piece of wall or roof (one of TEX) is a patch: the strokes found in it are strewn over the face afresh, so no pattern comes back."""
    if src is not None and any(src is q for q in TEX): patch = flat(src); rep = reps([V[a], V[b], V[c], V[d]], src, fine)
    La, Lb = max(np.linalg.norm(V[b]-V[a]), np.linalg.norm(V[c]-V[d])), max(np.linalg.norm(V[d]-V[a]), np.linalg.norm(V[c]-V[b])); n, m = max(2, int(np.ceil(La/cell/rep[0]))*rep[0]), max(2, int(np.ceil(Lb/cell/rep[1]))*rep[1])
    s, t = np.linspace(0, 1, n+1), np.linspace(0, 1, m+1); lo, hi, le, ri = edge(a, b, s, wob), edge(d, c, s, wob), edge(a, d, t, wob), edge(b, c, t, wob); S, T = s[None, :, None], t[:, None, None]
    P = (1-T)*lo[None]+T*hi[None]+(1-S)*le[:, None]+S*ri[:, None]-((1-S)*(1-T)*V[a]+S*(1-T)*V[b]+S*T*V[c]+(1-S)*T*V[d])
    if src is None: U = seen(P)
    else:
        q = np.array(src, float); q = np.array([[q[0], q[3]], [q[2], q[3]], [q[2], q[1]], [q[0], q[1]]]) if q.ndim == 1 else q; tri = lambda w, k: 1-np.abs((w*k+(1 if flip and k == rep[0] else 0)) % 2-1) if k > 1 or flip else w
        s2, t2 = tri(s, rep[0])[None, :, None], (1-np.abs((t*rep[1]) % 2-1))[:, None, None] if rep[1] > 1 else T; U = (1-t2)*((1-s2)*q[0]+s2*q[1])+t2*((1-s2)*q[3]+s2*q[2])
    if skirt: k_ = min(len(U)-1, max(1, int(round(skirt/cell)))); P = np.concatenate([P[:1]-[0, skirt, 0], P]); U = np.concatenate([U[k_:k_+1], U])      # below ground level the wall is its own mirror image
    FACES.append(dict(name=name, P=P, U=U, way=way, kind=kind, shade=shade, per=per, sk=1 if skirt else 0, patch=patch, fine=fine))
def line(a, b, style=1, w=1., wob=1.): n = max(2, int(np.linalg.norm(V[b]-V[a])/.4)+1); LINES.append(dict(P=edge(a, b, np.linspace(0, 1, n+1), wob), style=style, w=w))
def lines(*names, style=1, w=1.):
    for a, b in zip(names, names[1:]): line(a, b, style, w)

# ---------- pieces of the painting used again on the sides he couldn't see ----------
WIN1, WIN2, WINL, PLAIN, ASHLAR = (598, 880, 742, 1355), (832, 885, 988, 1350), (362, 915, 545, 1362), [(330, 1200), (408, 1200), (408, 975), (346, 975)], [(1235, 925), (1360, 1015), (1360, 888), (1195, 888)]
BLUE, STRIPE, CHAP, PILLAR, BROWN = [(822, 640), (905, 715), (900, 585), (790, 585)], (1404, 1000, 1548, 1400), (1084, 1196, 1335, 1366), (772, 1045, 824, 1372), [(420, 862), (560, 800), (650, 692), (545, 692)]
ORANGE, SLATE, TILES, OLIVE, _ = (1184, 712, 1318, 850), [(716, 838), (786, 838), (752, 690), (720, 690)], [(872, 850), (932, 850), (846, 690), (796, 690)], [(618, 850), (686, 850), (682, 775), (655, 790)], None
WHITE, COTTAGE = (1000, 1900, 1290, 2050), (1100, 1200, 1330, 1300); TEX = [STRIPE, PLAIN, ASHLAR, BLUE, CHAP, PILLAR, BROWN, ORANGE, SLATE, TILES, OLIVE, WHITE, COTTAGE]

# ---------- the choir ----------
pts(Lb=(275, 1400, 23.3), Lt=(258, 907, 23.5), V0b=(572, 1392, 21.3), V0t=(545, 893, 21.5), V1b=(800, 1376, 19.7), V1t=(790, 846, 19.9), V2b=(1010, 1362, 20.8), V2t=(1000, 903, 20.9), V3b=(1062, 1330, 23.2), V3t=(1055, 932, 23.2))
bend("V0t", "V1t", (600, 862), (700, 845)); bend("V1t", "V2t", (860, 846), (945, 866)); bend("Lt", "V0t", (400, 905)); bend("Lb", "V0b", (420, 1360))
inv(C2b=(3.3, -3.1, 2.7), C2t=(3.3, -3.1, 9.3), Mb=(-4.9, -7.6, 2.7), Mt=(-4.85, -7.6, 9.8), L2b=(-4.9, -3.1, 2.7), L2t=(-4.8, -3.1, 9.7))
face("left wall", "Lb", "V0b", "V0t", "Lt", skirt=1.4); face("apse 1", "V0b", "V1b", "V1t", "V0t", skirt=1.4); face("apse 2", "V1b", "V2b", "V2t", "V1t", skirt=1.4)
face("apse 3", "V2b", "V3b", "V3t", "V2t", src=WIN2, skirt=1.4); face("choir right", "V3b", "C2b", "C2t", "V3t", src=PLAIN, skirt=1.4); face("choir left 1", "Mb", "Lb", "Lt", "Mt", src=WINL, skirt=1); face("choir left 2", "L2b", "Mb", "Mt", "L2t", src=WIN1, skirt=1)
lines("Lb", "Lt"); lines("V0b", "V0t"); lines("V2b", "V2t"); lines("V3b", "V3t"); lines("Mb", "Mt", w=.8)
# its roof, swung like a tent
pts(RL=(238, 900, 23.1), R0=(500, 893, 21.3), R1=(700, 848, 20.1), R2=(858, 847, 19.85), R3=(1015, 925, 20.7), AX=(712, 612, 24.), N1=(535, 668, 24.6)); inv(RB=(4.7, -4.7, 9.2), KB=(-.5, -4.7, 13.9), LB=(-5.2, -3.1, 9.6))
bend("RL", "N1", (310, 850), (400, 805), (460, 750), (510, 700)); bend("N1", "AX", (600, 662), (690, 640)); bend("R0", "AX", (560, 830), (620, 760), (675, 680)); bend("R1", "AX", (700, 770), (707, 690)); bend("R2", "AX", (800, 770), (760, 690)); bend("R3", "AX", (930, 830), (860, 740), (800, 675), (755, 640))
bend("R0", "R1", (560, 865), (630, 852)); bend("R1", "R2", (780, 843)); bend("R2", "R3", (945, 868)); bend("RL", "R0", (310, 897), (400, 896))
rf = dict(kind=13, way=(0, 1)); face("roof brown", "RL", "R0", "AX", "N1", way=(.55, 1), kind=13); face("roof olive", "R0", "R1", "AX", "AX", patch=flat(OLIVE), **rf); face("roof slate", "R1", "R2", "AX", "AX", **rf); face("roof tiles", "R2", "R3", "AX", "AX", patch=flat(TILES), **rf)
face("roof right", "R3", "RB", "KB", "AX", src=TILES, **rf); face("roof left", "LB", "RL", "N1", "KB", src=BROWN, rep=(2, 1), way=(.3, 1), kind=13)
lines("RL", "N1", "AX", style=2); lines("R0", "AX", style=2); lines("R1", "AX", style=2, w=.8); lines("R2", "AX", style=2, w=.8); lines("R3", "AX", style=2); lines("RL", "R0", "R1", "R2", "R3", "RB", style=2, w=1.1); lines("LB", "RL", style=2); lines("AX", "KB", style=2)
# ---------- the stepped gable before the tower ----------
pts(GR=(1122, 882, 24.1), GP=(795, 480, 27.)); inv(GL=(-5.3, -5., 10.), GRb=(4.6, -5., 3.), GLb=(-5.2, -5., 3.), G2=(-.4, -2.3, 16.2), GR2=(5.2, -3., 10.2), GL2=(-5.3, -3., 10.1)); bend("GR", "GP", (1010, 750), (900, 645), (830, 555)); bend("GL", "GP", (660, 830), (738, 620), (775, 525))
face("gable", "GL", "GR", "GP", "GP", src=BLUE, rep=(3, 2), way=(1, .1), kind=14); face("gable foot", "GLb", "GRb", "GR", "GL", src=PLAIN, rep=(4, 2), way=(1, 0), kind=14); face("saddle right", "GR", "GR2", "G2", "GP", src=(1190, 712, 1250, 850), kind=14); face("saddle left", "GL2", "GL", "GP", "G2", src=BROWN, kind=14); lines("GR", "GP", style=2, w=1.2); lines("GL", "GP", style=2, w=1.2)
# ---------- the tower ----------
pts(TFLt=(806, 318, 29.4), TFRt=(1082, 306, 27.4), TBRt=(1158, 352, 31.6), TFLm=(803, 655, 29.9), TFRm=(1090, 655, 27.3), TBRm=(1188, 655, 31.4)); inv(TBLt=(-2.55, 2.5, 21.4), TBLm=(-2.6, 2.6, 15.8), TFLb=(-2.6, -2.5, 9), TFRb=(2.6, -2.5, 9), TBRb=(2.7, 2.6, 9), TBLb=(-2.6, 2.6, 9))
bend("TFLt", "TFRt", (830, 308), (950, 303)); tw = dict(kind=15); FRONT, FRONT2, SHAFT = [(812, 640), (1078, 640), (1076, 312), (814, 322)], [(1078, 640), (812, 640), (814, 322), (1076, 312)], (1044, 652, 1122, 800)
face("tower front", "TFLm", "TFRm", "TFRt", "TFLt", **tw); face("tower right", "TFRm", "TBRm", "TBRt", "TFRt", src=FRONT2, **tw); face("tower back", "TBRm", "TBLm", "TBLt", "TBRt", src=FRONT, shade=.94, **tw); face("tower left", "TBLm", "TFLm", "TFLt", "TBLt", src=FRONT2, shade=.96, **tw)
for n, a, b in (("front", "TFL", "TFR"), ("right", "TFR", "TBR"), ("back", "TBR", "TBL"), ("left", "TBL", "TFL")): face("shaft "+n, a+"b", b+"b", b+"m", a+"m", src=SHAFT, rep=(2, 2), **tw); line(a+"t", b+"t", 2); line(a+"m", b+"m", 1, .8)
for n in ("TFL", "TFR", "TBR", "TBL"): lines(n+"b", n+"m", n+"t")
pts(QFLb=(828, 306, 29.), QFRb=(1062, 301, 27.8), QFLt=(832, 262, 29.), QFRt=(1052, 248, 27.8), QP=(917, 152, 28.5)); inv(QBRb=(2.3, 2.4, 20.8), QBLb=(-2.3, 2.4, 20.8), QBRt=(2.3, 2.4, 21.7), QBLt=(-2.3, 2.4, 21.7), QBP=(.1, 2.4, 23.7)); bend("QFRt", "QP", (1000, 234)); bend("QFLt", "QP", (858, 246))
face("cap", "TFLt", "TFRt", "TBRt", "TBLt", src=SLATE, way=(1, 0), kind=15); face("belfry wall", "QFLb", "QFRb", "QFRt", "QFLt", **tw); face("belfry gable", "QFLt", "QFRt", "QP", "QP", **tw)
face("belfry back", "QBRb", "QBLb", "QBLt", "QBRt", src=[(838, 300), (1040, 298), (1040, 262), (838, 268)], **tw); face("belfry gable back", "QBRt", "QBLt", "QBP", "QBP", src=[(848, 262), (1035, 262), (925, 170), (912, 170)], **tw)
face("belfry roof right", "QFRb", "QBRb", "QBP", "QP", src=SLATE, rep=(2, 1), **tw); face("belfry roof left", "QBLb", "QFLb", "QP", "QBP", src=BROWN, **tw); lines("QFLt", "QP", "QFRt", style=2, w=1.1); lines("QBLt", "QBP", "QBRt", style=2); lines("QP", "QBP", style=2); lines("QFLb", "QFRb", style=1, w=.8); lines("QFLb", "QFLt"); lines("QFRb", "QFRt"); lines("QBLb", "QBLt"); lines("QBRb", "QBRt")
# ---------- the transepts ----------
pts(XFL=(1120, 878, 26.6), XFR=(1385, 868, 24.), XFRb=(1395, 1398, 23.9), ZFL=(1106, 868, 26.2), ZFR=(1390, 864, 23.7), ZRr=(1402, 690, 27.1), ZRl=(1150, 697, 30.), XBR=(1500, 937, 29.4), XBRb=(1500, 1410, 29.4), XAP=(1418, 703, 27.2), X3=(1562, 1022, 34.2), X3b=(1560, 1386, 34.2))
inv(XFLb=(3.1, -3.2, 2.7), RVr=(7.5, 3.4, 10.6), RVl=(2.5, 3.4, 10.6)); bend("ZRl", "ZRr", (1195, 704), (1260, 682), (1330, 678)); bend("XAP", "XBR", (1450, 790), (1480, 890)); bend("XBR", "X3", (1525, 965))
face("transept front", "XFLb", "XFRb", "XFR", "XFL", src=ASHLAR, rep=(1, 2), way=(1, 0), kind=16, skirt=1); face("orange roof", "ZFL", "ZFR", "ZRr", "ZRl", src=[(1122, 858), (1364, 858), (1376, 694), (1160, 704)], way=(.2, 1), kind=17); face("orange roof back", "RVr", "RVl", "ZRl", "ZRr", src=ORANGE, rep=(2, 1), way=(.1, 1), kind=17)
face("north gable", "XFR", "XBR", "XAP", "XAP", src=STRIPE, kind=19); face("north wall", "XFRb", "XBRb", "XBR", "XFR", src=WINL, kind=19, skirt=1.2)
face("annexe", "XBRb", "X3b", "X3", "XBR", src=STRIPE, rep=(2, 1), kind=19, skirt=1.5); lines("XFR", "XAP", "XBR", "X3", style=2, w=1.2); lines("XFRb", "XFR"); lines("XBRb", "XBR"); lines("X3b", "X3"); lines("ZRl", "ZRr", style=2, w=1.2); lines("ZFL", "ZFR", style=1, w=1.6); lines("RVl", "RVr")
inv(X4b=(4.4, 9., 3.), X4=(4.4, 9., 12.2), NRf=(4.4, 2.9, 11.3), Y0=(4.3, 3.1, 12.8)); face("annexe end", "X3b", "X4b", "X4", "X3", src=PLAIN, kind=19, skirt=1.); face("annexe roof", "XBR", "X3", "X4", "Y0", src=BROWN, kind=19); lines("X3", "X4", style=2)
inv(WFRb=(-2.5, -3.2, 3), WFLb=(-7.5, -3.2, 3), WFR=(-2.5, -3.2, 10.4), WFL=(-7.4, -3.2, 10.3), WBLb=(-7.4, 3.2, 3), WBL=(-7.5, 3.2, 10.5), WBRb=(-2.5, 3.2, 3), WBR=(-2.5, 3.2, 10.5), WAP=(-7.4, .1, 14.7), WR=(-2.4, 0, 14.9), WoF=(-7.7, -3.5, 10.), WoFr=(-2.4, -3.5, 10.1), WoB=(-7.7, 3.5, 10.1), WoBr=(-2.4, 3.5, 10.2))
face("south front", "WFLb", "WFRb", "WFR", "WFL", src=ASHLAR, rep=(1, 2), way=(1, 0), kind=16, skirt=1); face("south wall", "WBLb", "WFLb", "WFL", "WBL", src=WIN1, rep=(2, 1), kind=16, skirt=1); face("south gable", "WBL", "WFL", "WAP", "WAP", src=STRIPE, rep=(2, 1), kind=16); face("south back", "WBRb", "WBLb", "WBL", "WBR", src=WIN2, rep=(1, 1), kind=16, skirt=1)
face("south roof front", "WoF", "WoFr", "WR", "WAP", src=ORANGE, rep=(2, 1), kind=17); face("south roof back", "WoBr", "WoB", "WAP", "WR", src=BROWN, kind=17); lines("WoF", "WAP", "WoB", style=2, w=1.2); lines("WAP", "WR", style=2); lines("WoF", "WoFr"); lines("WoB", "WoBr"); lines("WFLb", "WFL"); lines("WBLb", "WBL")
# ---------- the little round chapel ----------
pts(K0=(1066, 1035, 25.6), K1=(1112, 1015, 24.2), K2=(1190, 1006, 23.3), K3=(1275, 1018, 23.2), K4=(1345, 1055, 24.2), K0b=(1075, 1322, 25.6), K1b=(1120, 1345, 24.2), K2b=(1190, 1372, 23.3), K3b=(1275, 1380, 23.2), K4b=(1342, 1366, 24.2), KA=(1145, 886, 25.5)); inv(K5=(6.9, -3.0, 8.), K5b=(6.9, -3.0, 3.))
for i in range(4): face(f"chapel {i}", f"K{i}b", f"K{i+1}b", f"K{i+1}", f"K{i}", way=(1, .02), kind=18, skirt=1.2); face(f"chapel roof {i}", f"K{i}", f"K{i+1}", "KA", "KA", kind=18, patch=np.array([(1112, 1008), (1275, 1010), (1165, 900), (1140, 900)], float) if i in (0, 3) else None); line(f"K{i}", f"K{i+1}", 1, 1.2)
face("chapel 4", "K4b", "K5b", "K5", "K4", src=CHAP, way=(1, 0), kind=18, skirt=1.2); face("chapel roof 4", "K4", "K5", "KA", "KA", src=OLIVE, kind=18); lines("K0", "KA", style=2); lines("K2", "KA", style=2, w=.8); lines("K4", "KA", style=2)
# ---------- the nave ----------
NV = [3., 7.1, 11.2, 15.3, 19.5]
for i, v in enumerate(NV): inv(**{f"Nr{i}b": (4.45, v, 3.), f"Nr{i}": (4.4, v, 11.1), f"Nl{i}b": (-4.45, v, 3.), f"Nl{i}": (-4.4, v, 11.1)})
inv(Er0=(4.8, 2.6, 10.8), Er1=(4.8, 19.9, 10.8), El0=(-4.8, 2.6, 10.8), El1=(-4.8, 19.9, 10.8), H0=(0, 2.4, 15.9), H1=(.1, 19.8, 15.6), WP=(.1, 19.5, 15.9), Hm=(0, 11, 15.4))
for i in range(4):
    face(f"nave right {i}", f"Nr{i}b", f"Nr{i+1}b", f"Nr{i+1}", f"Nr{i}", src=[WIN2, WIN1, WINL, WIN2][i], kind=20, skirt=1); face(f"nave left {i}", f"Nl{i+1}b", f"Nl{i}b", f"Nl{i}", f"Nl{i+1}", src=[WIN1, WINL, WIN2, WIN1][i], kind=20, skirt=1)
face("nave roof right", "Er0", "Er1", "H1", "H0", src=BROWN, rep=(4, 1), way=(.2, 1), kind=20); face("nave roof left", "El1", "El0", "H0", "H1", src=BROWN, rep=(4, 1), way=(-.2, 1), kind=20, shade=.95)
GW_ = float(height(*(C+19.6*A)))-.15; inv(PRb=(1.5, 19.6, GW_), PLb=(-1.4, 19.6, GW_), PR=(1.5, 19.6, 9.), PL=(-1.4, 19.6, 9.), PRt=(1.5, 19.5, 11.2), PLt=(-1.4, 19.5, 11.2))
wf = dict(kind=20, skirt=1, wob=.2); face("west right", "Nr4b", "PRb", "PRt", "Nr4", src=PLAIN, **wf); face("west left", "PLb", "Nl4b", "Nl4", "PLt", src=PLAIN, **wf); face("west door", "PRb", "PLb", "PL", "PR", src=PLAIN, **wf); face("west rose", "PR", "PL", "PLt", "PRt", src=PLAIN, way=(1, .3), kind=20, wob=.2)
face("west gable", "Nr4", "Nl4", "WP", "WP", src=PLAIN, rep=(3, 2), way=(1, 0), kind=20, wob=.2); lines("Nr4", "WP", "Nl4", style=2, w=1.2); lines("Er0", "Er1", style=2); lines("El0", "El1", style=2); lines("H0", "H1", style=2); lines("Nr4b", "Nr4"); lines("Nl4b", "Nl4"); lines("PRb", "PR"); lines("PLb", "PL")
# ---------- buttresses ----------
def box(name, q, top, src, kind, way=(0, 1), cap=None, skirt=1.2):
    """q: four floor corners (front left, front right, back right, back left) as world points; top: their heights."""
    for i, (p, h) in enumerate(zip(q, top)): V[f"{name}{i}b"] = np.array(p, float); V[f"{name}{i}"] = np.array([p[0], h, p[2]]); 
    for i, j in ((0, 1), (1, 2), (3, 0), (2, 3)): face(f"{name} {i}", f"{name}{i}b", f"{name}{j}b", f"{name}{j}", f"{name}{i}", src=src, kind=kind, way=way, skirt=skirt, wob=.4)
    face(name+" cap", name+"0", name+"1", name+"2", name+"3", src=cap or SLATE, kind=kind, wob=.4); [line(f"{name}{i}b", f"{name}{i}", 1, .8, .4) for i in range(4)]; [line(f"{name}{i}", f"{name}{(i+1) % 4}", 1, .8, .4) for i in range(4)]
def pbox(name, a, b, back, h0, h1, src, kind, cap=None):        # from two painted front corners (px, z), going back by a vector
    P = [np.array([(x-800)/F*z, h0, z]) for x, z in (a, b)]; d = np.array([back[0], 0, back[1]]); q = [P[0], P[1], P[1]+d, P[0]+d]; box(name, q, h1, src, kind, cap=cap)
hh = lambda py, z: EYE+(HOR-py)/F*z
pbox("Bc", (766, 19.), (826, 19.15), (.05, 1.0), 2.8, [hh(1040, 19), hh(1040, 19.1), hh(935, 19.9), hh(935, 19.9)], PILLAR, 12, cap=(764, 942, 806, 1036)); pbox("Bo", (548, 20.7), (596, 20.6), (-.1, 1.), 2.6, [hh(1052, 20.7), hh(1052, 20.6), hh(970, 21.5), hh(970, 21.5)], PILLAR, 12, cap=(538, 975, 578, 1040))
pbox("Br", (992, 20.2), (1050, 20.5), (.1, 1.2), 2.8, [hh(930, 20.2), hh(930, 20.5), hh(905, 21.4), hh(905, 21.4)], (985, 940, 1050, 1350), 12)
pbox("Bn", (1372, 23.4), (1409, 23.3), (.35, .9), 2.9, [hh(850, 23.4), hh(850, 23.3), hh(835, 24), hh(835, 24)], (1376, 860, 1406, 1100), 16); pbox("Bm", (1398, 22.5), (1464, 23.1), (.6, 1.), 2.8, [hh(1118, 22.5), hh(1112, 23.1), hh(1080, 23.8), hh(1080, 23.8)], CHAP, 16)
pbox("Ch", (1386, 26.7), (1423, 26.9), (.25, .5), 13.5, [hh(612, 26.7), hh(612, 26.9), hh(608, 27.2), hh(608, 27.2)], (1392, 616, 1414, 690), 16); pbox("Tu", (1160, 31.2), (1186, 31.5), (.4, .8), 11., [hh(470, 31.2), hh(480, 31.5), hh(462, 32.2), hh(462, 32.2)], (1166, 480, 1184, 640), 15)
for i, v in enumerate(NV[1:]):
    for sgn, n in ((1, "Nbr"), (-1, "Nbl")):
        if sgn > 0 and i == 0: continue
        w = .38; q = [loc(sgn*5.5, v-w*sgn, 3.), loc(sgn*5.5, v+w*sgn, 3.), loc(sgn*4.3, v+w*sgn, 3.), loc(sgn*4.3, v-w*sgn, 3.)]; box(f"{n}{i}", q, [7.9, 7.9, 9.6, 9.6], PILLAR, 20, cap=(764, 942, 806, 1036))
# the great stepped one on the left
pts(S3a=(182, 1455, 20.4), S3b=(243, 1455, 20.4), S3c=(238, 1320, 20.4), S3d=(178, 1330, 20.4), S3e=(268, 1268, 21.3), S3f=(203, 1275, 21.3), S2a=(203, 1285, 21.4), S2b=(264, 1280, 21.4), S2c=(262, 1188, 21.4), S2d=(196, 1194, 21.4), S2e=(302, 1118, 22.2), S2f=(233, 1122, 22.2), S1a=(228, 1130, 22.3), S1b=(293, 1130, 22.3), S1c=(290, 1048, 22.3), S1d=(224, 1035, 22.3), S1p=(250, 976, 22.2), S1q=(300, 978, 23.5), S1r=(342, 1048, 23.2),
    J3=(352, 1355, 23.), J3t=(350, 1250, 23.), J2=(346, 1262, 23.05), J2t=(346, 1130, 23.05), J1=(343, 1135, 23.1), J1t=(340, 1045, 23.1), I3=(252, 1420, 23.6), I3t=(250, 1255, 23.6), I2=(250, 1262, 23.6), I2t=(252, 1125, 23.6), I1=(252, 1130, 23.6), I1t=(248, 1035, 23.6), S1s=(205, 1048, 22.2), S1t=(236, 1040, 23.7))
bl = dict(kind=11, wob=.4); FR, SD = (184, 1335, 236, 1440), (246, 1262, 342, 1400)
face("step 3", "S3a", "S3b", "S3c", "S3d", skirt=1., **bl); face("step 3 side", "S3b", "J3", "J3t", "S3c", skirt=1., **bl); face("step 3 other", "I3", "S3a", "S3d", "I3t", src=FR, rep=(2, 1), skirt=1., **bl); face("step 3 cap", "S3d", "S3c", "S3e", "S3f", **bl); face("step 3 cap side", "S3c", "J3t", "J3t", "S3e", src=SD, **bl)
face("step 2", "S2a", "S2b", "S2c", "S2d", **bl); face("step 2 side", "S2b", "J2", "J2t", "S2c", **bl); face("step 2 other", "I2", "S2a", "S2d", "I2t", src=FR, rep=(2, 1), **bl); face("step 2 cap", "S2d", "S2c", "S2e", "S2f", **bl)
face("step 1", "S1a", "S1b", "S1c", "S1d", **bl); face("step 1 side", "S1b", "J1", "J1t", "S1c", **bl); face("step 1 other", "I1", "S1a", "S1d", "I1t", src=FR, **bl); face("step 1 gablet", "S1d", "S1c", "S1p", "S1p", **bl); face("step 1 roof", "S1c", "S1r", "S1q", "S1p", **bl); face("step 1 roof other", "S1t", "S1s", "S1p", "S1q", src=(225, 1130, 290, 1185), **bl)
for q in (("S3a", "S3d", "S3c", "S3b"), ("S3d", "S3f"), ("S3c", "S3e"), ("S2a", "S2d", "S2c", "S2b"), ("S2d", "S2f"), ("S2c", "S2e"), ("S1a", "S1d"), ("S1b", "S1c", "S1r"), ("S1s", "S1p", "S1c"), ("S1p", "S1q")): lines(*q, w=.8)

# what a visitor bumps into, seen from above
PLAN = [[uv(V[n]) for n in ("Lb", "V0b", "V1b", "V2b", "V3b")]+[(4.4, -3.2), (7.4, -3.2), (7.4, 9), (4.5, 9), (4.5, 19.6), (-4.5, 19.6), (-4.5, 3.2), (-7.5, 3.2), (-7.5, -3.2), (-4.9, -3.2)], [uv(V[f"K{i}b"]) for i in range(5)]+[(6.9, -3)], *[[uv(V[f"{b}{i}b"]) for i in range(4)] for b in ("Bc", "Bo", "Br", "Bn", "Bm")], [uv(V[n]) for n in ("S3a", "S3b", "J3", "I3")]]+[[(s*4.3, v-.4), (s*5.6, v-.4), (s*5.6, v+.4), (s*4.3, v+.4)] for v in NV[1:] for s in (1, -1)]
PLAN = [[list(C+u*R+v*A) for u, v in q] for q in PLAN]

# ---------- the village, the walls and the cemetery ----------
CHURCH = len(FACES), len(LINES)                                 # what comes after this belongs to the village
PANE, PANE2 = (1098, 1050, 1168, 1190), (1184, 1046, 1256, 1176)
SOLID = []                                                      # more footprints
def quad(name, P, src, kind=21, fine=66., **k):
    for i, p in enumerate(P): V[f"{name}.{i}"] = np.array(p, float)
    face(name, *[f"{name}.{i}" for i in range(4)], src=src, rep=reps(P, src, fine) if len(P) == 4 and not np.allclose(P[2], P[3]) else (1, 1), kind=kind, fine=fine, cell=k.pop("cell", 1.1), wob=k.pop("wob", 1.), **k)
def hut(name, x, z, yaw, w, d, h, rise, wall, roof, doors=((-.2, 1.),), panes=((.22, 1.1),), chimney=.3, shade=1.):
    """A cottage. yaw turns its front (0 = facing the painter). w along the ridge, d deep."""
    c, s = np.cos(yaw), np.sin(yaw); g = min(float(height(x+u*c+v*s, z-u*s+v*c)) for u in (-w/2, w/2) for v in (-d/2, d/2))
    q = lambda u, v, y: [x+u*c+v*s, g+y, z-u*s+v*c]; K = [(-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2)]; o = .35
    for i in range(4):
        a, b = K[i], K[(i+1) % 4]; P = [q(*a, -.8), q(*b, -.8), q(*b, h), q(*a, h)]; quad(f"{name} w{i}", P, wall, shade=shade, way=(1, 0)); line(f"{name} w{i}.0", f"{name} w{i}.3", 1, .9)
        if i % 2: quad(f"{name} g{i}", [q(*a, h), q(*b, h), q(a[0], 0, h+rise), q(a[0], 0, h+rise)], wall, shade=shade, way=(1, 0))
    for i, sg in ((0, -1), (1, 1)):
        e = [q(-sg*(-w/2-o), sg*(d/2+o), h-.25), q(-sg*(w/2+o), sg*(d/2+o), h-.25), q(-sg*(w/2+o), 0, h+rise+.05), q(-sg*(-w/2-o), 0, h+rise+.05)]
        quad(f"{name} r{i}", e, roof, fine=66, way=(.15, 1)); n = f"{name} r{i}"; line(n+".0", n+".1", 1, 1.1); line(n+".0", n+".3", 1, 1.); line(n+".1", n+".2", 1, 1.)
        if i == 0: line(n+".3", n+".2", 2, 1.)
    for j, (t, y) in enumerate(doors): u = t*w; quad(f"{name} d{j}", [q(u-.5, -d/2-.05, -.1), q(u+.5, -d/2-.05, -.1), q(u+.48, -d/2-.05, 2.), q(u-.48, -d/2-.05, 2.)], PANE, fine=70, wob=.5); n = f"{name} d{j}"; lines(n+".0", n+".3", n+".2", n+".1", w=.7)
    for j, (t, y) in enumerate(panes):
        for sg in (-1, 1): u = t*w*-sg; quad(f"{name} p{j}{sg}", [q(u+sg*.42, sg*(d/2+.05), y), q(u-sg*.42, sg*(d/2+.05), y), q(u-sg*.42, sg*(d/2+.05), y+.95), q(u+sg*.42, sg*(d/2+.05), y+.95)], PANE2, fine=80, wob=.5); n = f"{name} p{j}{sg}"; lines(n+".0", n+".1", n+".2", n+".3", n+".0", w=.6)
    if chimney:
        u0 = chimney*w; T = [(u0-.3, -.28), (u0+.3, -.28), (u0+.3, .28), (u0-.3, .28)]
        for i in range(4): a, b = T[i], T[(i+1) % 4]; quad(f"{name} c{i}", [q(*a, h+rise-.7), q(*b, h+rise-.7), q(*b, h+rise+.75), q(*a, h+rise+.75)], (1392, 616, 1414, 690), fine=60, wob=.5); line(f"{name} c{i}.0", f"{name} c{i}.3", 1, .7)
        quad(f"{name} c4", [q(*t, h+rise+.75) for t in T], (1392, 616, 1414, 640), wob=.5)
    SOLID.append([[x+u*c+v*s, z-u*s+v*c] for u, v in K])
def wall(name, P, h=1.3, t=.38, src=None, step=4., kind=22, fine=62):
    """A low wall along a line of points on the ground, following the ground up and down."""
    P = [np.array(p, float) for p in P]; pts_ = [P[0]]
    for a, b in zip(P, P[1:]): n = max(1, round(np.linalg.norm(b-a)/step)); pts_ += [a+(b-a)*(i+1)/n for i in range(n)]
    D = [pts_[min(i+1, len(pts_)-1)]-pts_[max(i-1, 0)] for i in range(len(pts_))]; N = [np.array([d[1], -d[0]])/np.linalg.norm(d) for d in D]; g = [float(height(*p)) for p in pts_]
    pt = lambda i, sd, y: [pts_[i][0]+N[i][0]*sd*t/2, g[i]+y, pts_[i][1]+N[i][1]*sd*t/2]; k = dict(src=src or CHAP, kind=kind, way=(1, 0), fine=fine)
    for i in range(len(pts_)-1):
        j = i+1; quad(f"{name} f{i}", [pt(i, 1, -.4), pt(j, 1, -.4), pt(j, 1, h), pt(i, 1, h)], **k); quad(f"{name} b{i}", [pt(j, -1, -.4), pt(i, -1, -.4), pt(i, -1, h), pt(j, -1, h)], **k)
        quad(f"{name} t{i}", [pt(i, 1.2, h), pt(j, 1.2, h), pt(j, -1.2, h+.03), pt(i, -1.2, h+.03)], WHITE, kind=kind, way=(1, 0), fine=fine); line(f"{name} t{i}.0", f"{name} t{i}.1", 1, .9); line(f"{name} t{i}.3", f"{name} t{i}.2", 1, .9)
    for i, sg in ((0, -1), (len(pts_)-1, 1)): quad(f"{name} e{i}", [pt(i, sg, -.4), pt(i, -sg, -.4), pt(i, -sg, h), pt(i, sg, h)], **k); line(f"{name} e{i}.0", f"{name} e{i}.3", 1, .8); line(f"{name} e{i}.1", f"{name} e{i}.2", 1, .8)
    for a, b in zip(P, P[1:]): n = np.array([b[1]-a[1], a[0]-b[0]])/np.linalg.norm(b-a)*t*.6; SOLID.append([list(a+n), list(b+n), list(b-n), list(a-n)])
hut("left cottage", -17.6, 53., -.35, 6.4, 5., 2.9, 2.6, COTTAGE, ORANGE, shade=1.2); hut("left cottage 2", -27., 57., .5, 7.5, 5.2, 3., 3., WHITE, BROWN); hut("left cottage 3", -33.5, 45., 1.1, 6.5, 5., 2.8, 2.8, PLAIN, ORANGE)
hut("right house", 26.6, 56.5, .12, 8., 6.2, 5.2, 2.7, WHITE, SLATE, panes=((.22, 1.1), (.25, 3.6), (-.2, 3.6))); hut("right house 2", 35., 47., -.7, 7.5, 5.5, 3., 3., COTTAGE, ORANGE); hut("right house 3", 31., 27., -1.35, 7., 5.2, 2.9, 2.9, CHAP, BROWN, shade=1.1)
hut("down 1", 9.6, -9.5, -1.3, 7., 5.2, 2.9, 2.8, WHITE, BROWN); hut("down 2", -10.8, -13., 1.45, 7.8, 5.4, 3., 3., COTTAGE, ORANGE); hut("down 3", 11.5, -23., -1.75, 7.5, 5.4, 3., 2.9, CHAP, ORANGE, shade=1.15); hut("down 4", -11., -28.5, 1.75, 7.2, 5.2, 2.9, 2.9, PLAIN, BROWN)
hut("down 5", 6.8, -38., -2., 7.6, 5.6, 4.8, 2.7, WHITE, SLATE, panes=((.22, 1.1), (.25, 3.5), (-.2, 3.5))); hut("down 6", -13.5, -43., 1.9, 7., 5.2, 2.9, 2.9, CHAP, ORANGE, shade=1.15); hut("down 7", 22., -33., -1.2, 7.4, 5.2, 3., 3., COTTAGE, BROWN); hut("down 8", -24., -21., 1., 7.4, 5.2, 3., 3., WHITE, ORANGE)
wall("left wall", [(-31., 37.), (-22., 35.2), (-11.9, 33.8)], .75, .4, CHAP); wall("lane wall", [(12.6, 58.5), (12.2, 66.), (13.6, 74.), (16.6, 81.5)], 1.05, .4)
GATE = (22., 90.); wall("yard front l", [(11., 90.4), (20.7, 90.)], 1.45, fine=95); wall("yard front r", [(23.3, 90.), (33.4, 90.4)], 1.45, fine=95); wall("yard left", [(10.8, 110.), (11., 90.4)], 1.45, fine=80); wall("yard right", [(33.4, 90.4), (33.2, 110.)], 1.45, fine=80); wall("yard back", [(33.2, 110.), (22., 110.4), (10.8, 110.)], 1.6, fine=105)
for i, x in enumerate((20.55, 23.45)):                          # gateposts
    g = float(height(x, 90.)); r = .34; T = [(-r, -r), (r, -r), (r, r), (-r, r)]
    for j in range(4): a, b = T[j], T[(j+1) % 4]; quad(f"post{i} {j}", [[x+a[0], g-.3, 90+a[1]], [x+b[0], g-.3, 90+b[1]], [x+b[0]*.95, g+2.2, 90+b[1]*.95], [x+a[0]*.95, g+2.2, 90+a[1]*.95]], PILLAR, kind=22, fine=80, wob=.4); line(f"post{i} {j}.0", f"post{i} {j}.3", 1, .9)
    quad(f"post{i} c", [[x+a*1.2, g+2.2, 90+b*1.2] for a, b in T], SLATE, kind=22, wob=.4); lines(*[f"post{i} c.{j}" for j in (0, 1, 2, 3, 0)], w=1.); SOLID.append([[x+a*1.2, 90+b*1.2] for a, b in T])

if __name__ == "__main__":
    import cv2, os; D = os.path.dirname(os.path.abspath(__file__)); im = cv2.imread(D+"/build/church.png"); im = im[int(im.shape[0]*.004):int(im.shape[0]*.996), int(im.shape[1]*.004):int(im.shape[1]*.996)]; im = cv2.resize(im, (1600, 2065), interpolation=cv2.INTER_AREA); o = im.copy()
    for f in FACES:
        q = seen(f["P"][f["sk"]:]); nz = np.cross(f["P"][-1, 0]-f["P"][0, 0], f["P"][0, -1]-f["P"][0, 0]); c = (0, 255, 255)
        if f["kind"] >= 20: continue
        for r in (q[0], q[-1], q[:, 0], q[:, -1]): cv2.polylines(o, [r.astype(np.int32)], False, c, 2, cv2.LINE_AA)
    cv2.imwrite(D+"/build/wire.png", np.hstack([o, im])[380:1500])
    def view(E, yaw, W=900, H=640, fo=700):
        v = np.full((H, W, 3), 235, np.uint8); quads = []; f_, r_ = np.array([np.sin(yaw), 0, np.cos(yaw)]), np.array([np.cos(yaw), 0, -np.sin(yaw)])
        for f in FACES:
            P = f["P"]-E; X, Y, Z = P@r_, P[..., 1], P@f_; Q = np.stack([W/2+X/np.maximum(Z, .1)*fo, H*.62-Y/np.maximum(Z, .1)*fo], -1); U = f["U"]
            for j in range(P.shape[0]-1):
                for i in range(P.shape[1]-1):
                    if Z[j:j+2, i:i+2].min() < .3: continue
                    u = U[j:j+2, i:i+2].mean((0, 1)); c = im[int(np.clip(u[1], 0, 2064)), int(np.clip(u[0], 0, 1599))].astype(int); quads.append((-Z[j:j+2, i:i+2].mean(), Q[[j, j, j+1, j+1], [i, i+1, i+1, i]], c))
        for _, q, c in sorted(quads, key=lambda t: t[0]): cv2.fillConvexPoly(v, q.astype(np.int32), [int(k) for k in c]); cv2.polylines(v, [q.astype(np.int32)], True, [int(k*.8) for k in c], 1, cv2.LINE_AA)
        return v
    cen = np.array([4.5, 0, 31.]); vs = []
    for k in range(8):
        a = k*np.pi/4; E = cen+np.array([-np.sin(a)*34, 5.2, -np.cos(a)*34]); vs.append(view(E, a))
    for E, a in (((0, 9, -52), 0.), ((22, float(height(22, 84))+1.6, 82), 0.), ((8, 4, 0), np.pi), ((30, 16, 84), np.pi+.25)): vs.append(view(np.array(E, float), a))
    cv2.imwrite(D+"/build/round.png", np.vstack([np.hstack(vs[i:i+2]) for i in range(0, 12, 2)])); print(len(FACES), "faces", sum(f["P"].shape[0]*f["P"].shape[1] for f in FACES), "points")
