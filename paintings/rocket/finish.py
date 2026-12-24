"""Stage 3: smoke, a crowd, the stroke library, depths, sky, the ground plan, and out into web/worlds/rocket."""
from sheet import *
import re
SKY, SMOKE, TREE, GLARE, WATER, SHORE = 1, 8, 6, 7, 9, 10
p = painting(); K = p.K; W, H = p.W, p.H; S2 = pickle.load(open(f"{p.build}/stage2.pkl", "rb")); BR = pickle.load(open(f"{p.build}/bridge.pkl", "rb")); p.big, p.cls = S2["big"], S2["cls"]; p.refresh(); cls = p.cls; sheet = Sheet(); sheet.items = S2["items"]
T = lambda pts, f=1.: [((x*f-20)*1.0241, (y*f-6.4)*1.0241) for x, y in pts]; V = lambda pts: T(pts, 1600/1200); rng = np.random.default_rng(4); Kb = K
# ---------- smoke: his scumbles, lifted off the dark they were dragged over ----------
def blot(h, w, r, soft=.09, streak=0.):
    """The outline of one veil: a rounded, uneven patch such as a loaded rag or a wide brush leaves."""
    yy, xx = np.mgrid[0:h, 0:w]; u, v = xx/w*2-1, yy/h*2-1; n = gaussian_filter(r.normal(size=(h, w)), (h/9, w/9)); n /= n.std(); f = gaussian_filter(r.normal(size=(h, w)), (h/40, w/40)); f /= f.std(); d = 1-(np.abs(u)**2.6+np.abs(v)**2.6)**(1/2.6)+.12*n+.035*f-.13
    if streak: s = gaussian_filter(r.normal(size=(h, w)), (h/16, .8)); s /= s.std(); d = d+streak*s
    return np.clip(d/soft, 0, 1)
SM = [((405,650,640,850), 3), ((345,800,560,1000), 2), ((235,400,470,700), 3), ((455,965,640,1190), 2), ((600,730,900,920), 1), ((360,140,620,330), 1), ((560,610,860,740), 2), ((690,60,980,330), 1), ((250,820,440,1080), 1)]
for (x0, y0, x1, y1), n in SM:
    (a0, b0), (a1, b1) = V([(x0, y0), (x1, y1)]); I = p.big[int(b0*Kb):int(b1*Kb), int(a0*Kb):int(a1*Kb)]; f = min(1., 420/max(I.shape[:2])); I = cv2.resize(I, None, fx=f, fy=f, interpolation=cv2.INTER_AREA).astype(np.float32); L = lab_of(I)[..., 0]; dark, pale = np.percentile(L, 6), np.percentile(L, 93); al = smooth(dark-.5, dark+(pale-dark)*.95, L)
    base = I[L < np.percentile(L, 12)].mean(0); F = unmix(I, base, al, .3)
    for k in range(n): m = blot(*L.shape, rng, .42, .05); sheet.add(F, (al*.92*m).astype(np.float32), "smoke", light=round(float((F*al[..., None]).sum()/al.sum()/3), 1))
# ---------- the two fires, just as he left them ----------
for (x0, y0, x1, y1), wide in (((8, 1070, 345, 1190), 1), ((385, 1085, 530, 1180), 0)):
    (a0, b0), (a1, b1) = V([(x0, y0), (x1, y1)]); I = S2["orig"][int(b0*Kb):int(b1*Kb), max(int(a0*Kb), 0):int(a1*Kb)]; f = min(1., 640/max(I.shape[:2])); I = cv2.resize(I, None, fx=f, fy=f, interpolation=cv2.INTER_AREA).astype(np.float32); lb_ = lab_of(I); L = lb_[..., 0]; yy, xx = np.mgrid[0:1:L.shape[0]*1j, 0:1:L.shape[1]*1j]
    al = smooth(np.percentile(L, 12)+1, np.percentile(L, 72), L+.5*np.maximum(lb_[..., 2]-14, 0)); base = I[L < np.percentile(L, 12)].mean(0); F = unmix(I, base, al, .3); n = gaussian_filter(rng.normal(size=L.shape), 14); n /= n.std(); edge = smooth(0, .16, np.minimum(np.minimum(xx, 1-xx)*1.3, np.minimum(yy*1.2, (1-yy)*2.))+.025*n)
    sheet.add(F, (al*edge).astype(np.float32), "fire", box=[round(float(v), 1) for v in (max(a0, 0), b0, a1, b1)])
# ---------- the crowd: shapes of one or two dark sweeps, filled with the dark he used for his own three ----------
def curve(pts, n=3):                                                  # corner cutting: a hand doesn't draw corners
    q = np.array(pts, float)
    for _ in range(n): r = np.roll(q, -1, 0); q = np.stack([q*.75+r*.25, q*.25+r*.75], 1).reshape(-1, 2)
    return q
def person(parts, seed, w=120, h=230, S=3):
    r = np.random.default_rng(seed); m = np.zeros((h*S, w*S), np.float32)
    for pts in parts:
        q = np.zeros_like(m)
        if len(pts) == 4 and np.isscalar(pts[0]): cv2.ellipse(q, (int(pts[0]*S+10*S), int(pts[1]*S+10*S)), (int(pts[2]*S), int(pts[3]*S)), 0, 0, 360, 1, -1)
        else: p2 = curve([(x, y+16 if y > 190 else y) for x, y in pts], 2); cv2.fillPoly(q, [np.round(p2*S+10*S).astype(np.int32)], 1)
        m = np.maximum(m, cv2.GaussianBlur(q, (0, 0), 2.1*S))
    yy, xx = np.mgrid[0:h*S, 0:w*S].astype(np.float32); wob = [gaussian_filter(r.normal(size=m.shape), 6*S)*52*S+gaussian_filter(r.normal(size=m.shape), 22*S)*190*S for _ in "xy"]; lean = r.uniform(-.07, .07); m = cv2.remap(m, (xx+lean*(yy-206*S)+wob[0]).astype(np.float32), (yy+wob[1]).astype(np.float32), cv2.INTER_LINEAR)
    down = gaussian_filter(r.normal(size=m.shape), (26*S, .9*S)); down /= down.std(); over = gaussian_filter(r.normal(size=m.shape), (.8*S, 14*S)); over /= over.std(); t = np.clip((yy/S-10)/196, 0, 1); m = smooth(.30, .66, m+down*(.035+.06*t**3)+over*(.02+.05*t**4)-.9*smooth(.93, 1.05, (yy/S-10)/196+down*.022+over*.012))
    Bx = V([(1000, 1390), (1050, 1545)]); src = S2["orig"][int(Bx[0][1]*K):int(Bx[1][1]*K), int(Bx[0][0]*K):int(Bx[1][0]*K)]; tex = cv2.resize(np.rot90(src), (w*S, h*S), interpolation=cv2.INTER_LINEAR).astype(np.float32)[::r.choice([-1, 1]), ::r.choice([-1, 1])]; grain = np.clip(tex/cv2.GaussianBlur(tex, (0, 0), 9*S), .74, 1.3)     # his level strokes, stood on end
    dark = np.array([27, 40, 31], np.float32)*r.uniform(.72, 1.05); warm = np.array([20, 36, 48], np.float32); q = r.uniform(.2, .7) if r.random() < .4 else 0; col = dark*(1-q)+warm*q; soft = gaussian_filter(r.normal(size=m.shape), (30*S, 5*S)); soft /= soft.std()
    pale = np.array([62, 92, 84], np.float32); touch = smooth(1.3, 2.1, soft)*.25*(t < .7); rgb = grain**.8*(col*(1+.16*soft[..., None])*(1-touch[..., None])+pale*touch[..., None])
    a = m*np.interp(t, [0, .5, .85, 1], [.97, .96, .88, .66])*np.clip(1+.05*down-.03, 0, 1); ys, xs = np.where(m > .02); sl = np.s_[max(ys.min()-2, 0):ys.max()+3, max(xs.min()-2, 0):xs.max()+3]; g = lambda im: cv2.resize(im, None, fx=1.7/S, fy=1.7/S, interpolation=cv2.INTER_AREA); a = g(a[sl].astype(np.float32)); a[0] = 0; a[:, 0] = a[:, -1] = 0; a[-6:] *= np.linspace(1, 0, 6)[:, None]; return g(rgb[sl].astype(np.float32)).clip(0, 255), a
HEAD = (50, 16, 7.5, 9.5); NECK = [(46,20),(54,20),(55,34),(45,34)]; BUN = (57, 13, 5, 5)
CROWD = [([HEAD, BUN, NECK, [(47,29),(54,29),(63,34),(66,48),(62,66),(57,82),(64,104),(76,150),(86,197),(16,197),(26,150),(37,104),(43,82),(37,66),(34,48),(38,34)]], 1.62),                      # a woman, wide skirt
 ([HEAD, NECK, [(40,6),(58,4),(66,12),(56,15),(40,13)], [(47,29),(54,29),(62,34),(66,50),(60,68),(56,80),(72,88),(86,104),(92,150),(104,197),(28,197),(34,150),(40,104),(43,80),(38,66),(35,48),(39,34)]], 1.66),    # with a bustle and a small hat
 ([(50,19,7.5,10), NECK, [(42,-4),(59,-4),(58,10),(66,12),(66,15),(34,15),(34,12),(43,10)], [(47,31),(55,31),(66,37),(70,58),(69,96),(66,124),(63,150),(62,197),(51,197),(50,150),(47,150),(46,197),(35,197),(34,150),(31,124),(30,96),(29,58),(34,37)]], 1.88),   # a man in a tall hat
 ([(50,16,7.5,10), NECK, [(47,29),(55,29),(66,35),(70,56),(68,96),(72,124),(65,150),(62,197),(39,197),(35,150),(30,124),(32,96),(30,56),(35,35)]], 1.74),
 ([(34,22,7.5,9.5), [(30,26),(38,26),(39,38),(29,38)], [(30,34),(39,34),(47,40),(50,56),(46,78),(42,92),(52,140),(60,197),(0,197),(10,140),(22,92),(26,78),(20,56),(22,40)], (72,15,7.5,10), [(68,20),(76,20),(77,34),(67,34)], [(64,-6),(81,-6),(80,7),(88,9),(88,12),(56,12),(56,9),(65,7)], [(69,29),(77,29),(88,35),(92,56),(90,110),(86,197),(62,197),(60,110),(56,56),(58,35)], [(44,52),(60,50),(64,62),(46,70)]], 1.86),   # a couple, arm in arm
 ([HEAD, BUN, NECK, [(47,29),(54,29),(62,34),(66,48),(61,66),(56,82),(64,120),(76,197),(20,197),(32,120),(42,82),(37,66),(34,48),(38,34)], (92,108,6,7.5), [(87,114),(97,114),(102,124),(104,160),(106,197),(78,197),(80,160),(82,124)], [(60,46),(68,52),(86,114),(90,122),(82,124),(60,74)]], 1.64),           # a mother with a child by the hand
 ([(52,16,7.5,9.5), NECK, [(36,9),(52,3),(68,10),(66,14),(52,11),(38,14)], [(47,29),(55,29),(64,34),(68,50),(62,70),(58,84),(66,130),(78,197),(24,197),(34,130),(43,84),(38,68),(35,48),(39,34)], [(60,38),(72,32),(86,16),(90,19),(78,42),(64,54)]], 1.66),           # one points up
 ([(55,46,7.5,9.5), [(51,50),(59,50),(60,62),(50,62)], [(50,58),(60,58),(69,66),(72,88),(68,112),(92,118),(98,128),(97,160),(99,197),(87,197),(86,160),(84,140),(62,142),(60,197),(36,197),(37,150),(38,120),(40,88),(42,66)]], 1.36),                                               # seated
 ([HEAD, NECK, [(28,10),(48,1),(72,9),(68,14),(50,10),(32,15)], [(47,29),(54,29),(62,34),(67,54),(63,84),(66,130),(72,197),(30,197),(36,130),(38,84),(34,54),(38,34)]], 1.68),
 ([(40,20,7.5,9.5), [(36,24),(44,24),(45,36),(35,36)], [(36,33),(45,33),(54,39),(57,56),(54,100),(58,197),(22,197),(26,100),(23,56),(26,39)], (62,22,7.5,9.5), [(58,26),(66,26),(67,38),(57,38)], [(58,35),(67,35),(76,41),(79,58),(75,96),(84,197),(50,197),(54,96),(50,58)], (86,34,6.5,8.5), [(82,38),(90,38),(91,48),(81,48)], [(82,45),(91,45),(99,51),(101,70),(99,120),(100,197),(77,197),(76,120),(74,70),(76,51)]], 1.78)]
for i, (parts, tall) in enumerate(CROWD): rgb, a = person(parts, 20+i); sheet.add(rgb, a, "ghost", tall=tall)
b_img, b_a, b_box = BR["barge"]; sheet.add(b_img, b_a, "barge", box=b_box)
for F, a, box in BR["specks"]: sheet.add(F, a, "last", box=box)
pieces = sheet.write(p); print({k: len(v) for k, v in pieces.items()})
# ---------- the stroke library ----------
lab1 = lab_of(cv2.GaussianBlur(p.small, (0, 0), 2)); yy, xx = np.mgrid[0:H, 0:W]; er = lambda m, e=7: cv2.erode(m.astype(np.uint8), np.ones((e, e), np.uint8)) > 0; calm = (yy < H-45) & (xx > 25) & (xx < W-25); vert = np.pi/2; sk, sm, tr, wa, sh = [er((cls == k) & calm) for k in (SKY, SMOKE, TREE, WATER, SHORE)]; pc = lambda m, *q: [float(v) for v in np.percentile(lab1[..., 0][m], q)]; a, b = pc(sk, 34, 72); c, d = pc(wa, 34, 70); e, f = pc(sh & (yy < H-90), 30, 66)
clean = no_glints(p.big); img = clean; sw = lambda m, n, L, Wd, ang, seed, **k: sweeps(img, K, m, n, L, Wd, ang, seed, **k); lib = {}
lib["sky_dark"] = sw(sk, 30, 190, 32, vert, 1, tone=(0, a)); lib["sky_mid"] = sw(sk, 36, 190, 34, vert, 2, tone=(a, b)); lib["sky_light"] = sw(sk, 26, 180, 34, vert, 3, tone=(b, 99)); lib["smoke"] = sw(sm, 26, 120, 30, vert, 4, apart=.35)
lib["tree"] = sw(tr, 34, 130, 28, vert, 5, apart=.4); lib["black"] = sw(tr | wa, 22, 150, 28, vert, 6, tone=(0, pc(tr, 40)[0]), apart=.4)
lib["water_dark"] = sw(wa, 28, 190, 27, 0., 7, tone=(0, c)); lib["water_mid"] = sw(wa, 34, 200, 28, 0., 8, tone=(c, d)); lib["water_light"] = sw(wa, 28, 200, 28, 0., 9, tone=(d, 99))
lib["sand_dark"] = sw(sh, 20, 150, 24, 0., 10, tone=(0, e), apart=.35); lib["sand"] = sw(sh, 32, 180, 26, .04, 11, tone=(e, f), apart=.35); lib["sand_light"] = sw(sh, 18, 160, 24, .04, 12, tone=(f, 99), apart=.35)
gl = np.zeros((H, W), np.uint8); cv2.fillPoly(gl, [np.array(V([(35,1112),(100,1100),(170,1112),(300,1130),(320,1148),(230,1168),(60,1166)])).astype(np.int32)], 1); img = p.big; lib["glare"] = sw((gl > 0), 18, 70, 15, .05, 13, tone=(pc(gl > 0, 45)[0], 99), apart=.25); fl = np.zeros((H, W), np.uint8); cv2.fillPoly(fl, [np.array(V([(425,1130),(500,1126),(502,1158),(430,1158)])).astype(np.int32)], 1); lib["flame"] = sw((fl > 0), 6, 40, 9, -.12, 14, tone=(pc(fl > 0, 50)[0], 99), apart=.12)
lib.update(BR["strips"]); pack_library(p, lib)
# ---------- canvas strokes and their depth ----------
st = p.find_strokes(size=1.7); x, y, kind = st[:, 0], st[:, 1], st[:, 5].astype(int); z = np.where(kind == SKY, 200., 75.); z[kind == SMOKE] = 63; z[kind == TREE] = 74; z[kind == GLARE] = 60; w = kind == WATER; z[w] = p.ground_z(x[w], y[w], far=150); w = kind == SHORE; z[w] = p.ground_z(x[w], y[w], far=60, level=.1); p.canvas(z)
# ---------- sky ----------
def tone(az, el):                                                     # darker over the gardens on the left, a paler haze over the river; smoke hanging in it
    e = np.degrees(el); dark, mid, pale = np.array([37., 44, 31]), np.array([51., 60, 45]), np.array([68., 79, 62]); left = smooth(-.22, -.46, az)*smooth(-2.6, -.9, az); behind = smooth(2.2, 2.9, np.abs(az)); f = p.sky_field; k = np.clip(.52+.20*f-.44*left*smooth(62, 28, e)-.22*behind*smooth(40, 0, e)-.25*smooth(45, 90, e)-.16*smooth(14, 0, e), 0, 1)[..., None]; return np.where(k < .5, dark+(mid-dark)*k*2, mid+(pale-mid)*(k*2-1))
p.sky(scale=1.5, colour=tone, angle=lambda az, el: np.pi/2+.35*p.sky_field*smooth(10, 40, np.degrees(el)), hold=60)
# ---------- the ground from above ----------
shore = [[float(v) for v in q.split(",")] for q in re.findall(r"\[(-?[\d.]+, -?[\d.]+)\]", re.search(r"SHORE = \[(.*)\];", open(f"{p.web}/plan.js").read()).group(1))]
g = Map(-64, -44, 128); land = g.shape(shore+[[-13, 90], [-90, 90], [-90, -60], [90, -60], [90, -26]]); sd = -g.distance(land); n1 = gaussian_filter(rng.normal(size=sd.shape), 14); n1 /= n1.std(); n2 = gaussian_filter(rng.normal(size=sd.shape), 4); n2 /= n2.std()
wide = np.interp(g.Z, [-20, 6, 24, 34, 50], [2.2, 7, 13, 4.5, 4.0]); wide = np.where(g.X > 8, np.interp(g.X, [8, 30], [6., 2.2]), wide); sandy = smooth(1.2, -1.2, sd-wide+n1*.9+n2*.35)*land; sandy = np.maximum(sandy, smooth(3.2, 1.6, np.hypot(g.X+18.8, (g.Z-51)*.7)+n2*.2)); g.write(p, [enc(sd, -8, 8)/255., sandy, np.round((.5+.25*np.clip(n1, -2, 2))*24)/24])
# ---------- out ----------
ratio = lambda k: [round(float(v)) for v in np.median(p.small[cls == k], axis=0)[::-1]]
p.export(quality=80, atlas_quality=82, thumb=S2["orig"], scene=dict(pieces=pieces, old=dict(H=BR["H"], HOR=BR["hor"], HW=BR["hw"], EYE=BR["eye"], sky=BR["sky"], colours=BR["colours"]), tones={str(k): ratio(k) for k in (SKY, SMOKE, TREE, GLARE, WATER, SHORE)}))
import shutil; [shutil.copy(f"{p.build}/bridge/{f}", f"{p.web}/{f}") for f in ("bridge.jpg", "bridge.bin.json")]; print(sum(os.path.getsize(f"{p.web}/{f}") for f in os.listdir(p.web))/1e6, "MB with the bridge")
