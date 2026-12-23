"""Step 1. The picture taken apart: which mountain is which, where the trees are, and the land as it would look without them."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
from scipy.ndimage import percentile_filter
HERE = os.path.dirname(os.path.abspath(__file__)); HOR, HW, EYE = 850, 2.0, 3.2
def load(): return Painting("winter", "winter.jpg", crop=(.0012, .0012, .9988, .9985), hor=HOR, hw=HW, eye=EYE)
SKY, SNOW, TREE = 1, 4, 7
# Outlines of the mountains, front to back: kind -> skyline as (x, y), left to right, running on past the edges of the canvas. FOOT: where they rise from the plain.
FOOT = [(-900, 884), (0, 890), (200, 886), (300, 885), (560, 878), (610, 868), (642, 861), (672, 872), (700, 882), (760, 893), (900, 899), (1100, 904), (1300, 902), (1600, 900), (2500, 896)]
LINES = {
  31: [(626, 862), (642, 838), (660, 820), (682, 804), (702, 784), (722, 757), (745, 727), (770, 700), (795, 673), (820, 655), (850, 646), (882, 645), (915, 650), (950, 662), (985, 680), (1010, 699), (1040, 722), (1070, 743), (1100, 765), (1140, 795), (1180, 826), (1220, 856), (1260, 882), (1300, 904)],
  25: [(60, 892), (120, 872), (170, 836), (200, 795), (228, 738), (262, 688), (300, 657), (340, 643), (375, 647), (410, 665), (440, 688), (470, 716), (500, 748), (530, 780), (565, 811), (600, 834), (630, 855), (650, 868)],
  24: [(-420, 890), (-200, 868), (0, 790), (70, 722), (120, 660), (160, 595), (190, 555), (218, 532), (250, 521), (300, 515), (350, 516), (400, 518), (430, 523), (455, 540), (475, 562), (490, 590), (501, 620), (512, 648), (526, 672), (546, 690), (580, 699), (620, 706), (680, 716), (745, 725), (800, 735), (860, 800), (900, 870)],
  29: [(700, 860), (760, 690), (800, 654), (815, 647), (830, 633), (843, 622), (856, 616), (868, 606), (878, 592), (890, 574), (902, 556), (906, 540), (910, 522), (922, 511), (942, 501), (950, 488), (960, 478), (985, 467), (1005, 466), (1025, 478), (1045, 494), (1058, 517), (1072, 540), (1086, 556), (1112, 574), (1160, 598), (1210, 628), (1260, 655), (1310, 679), (1360, 694), (1420, 698), (1480, 700), (1600, 706), (1800, 718), (2000, 748), (2200, 805), (2400, 866)],
  28: [(1000, 640), (1040, 545), (1076, 522), (1100, 514), (1130, 501), (1165, 475), (1195, 453), (1220, 431), (1240, 418), (1262, 408), (1285, 398), (1302, 396), (1325, 402), (1350, 411), (1375, 424), (1400, 445), (1440, 468), (1465, 487), (1500, 520), (1525, 548), (1550, 572), (1580, 592), (1600, 603), (1700, 662), (1800, 702), (1950, 758), (2150, 830), (2300, 866)],
  23: [(-300, 866), (-140, 818), (-60, 760), (0, 688), (30, 625), (60, 573), (90, 533), (105, 512), (122, 497), (140, 488), (165, 482), (195, 483), (210, 470), (230, 456), (250, 446), (275, 430), (295, 418), (320, 411), (345, 411), (370, 416), (395, 424), (425, 431), (450, 443), (470, 456), (500, 476), (530, 493), (555, 515), (575, 545), (595, 575), (615, 605), (630, 635), (645, 665), (660, 688), (690, 708), (720, 719), (745, 724), (790, 760), (840, 860)],
  27: [(930, 520), (985, 472), (1005, 460), (1020, 457), (1035, 449), (1055, 448), (1066, 455), (1076, 452), (1086, 444), (1100, 437), (1130, 428), (1165, 425), (1190, 434), (1210, 446), (1260, 500), (1330, 640)],
  21: [(420, 640), (470, 457), (490, 455), (493, 451), (512, 451), (513, 440), (522, 429), (530, 425), (534, 415), (548, 411), (560, 402), (575, 402), (588, 407), (602, 418), (612, 430), (620, 443), (622, 459), (628, 461), (640, 455), (655, 457), (670, 459), (680, 465), (686, 478), (692, 490), (702, 507), (712, 527), (718, 547), (723, 575), (727, 600), (737, 612), (755, 625), (775, 640), (800, 654), (850, 720), (880, 830)],
  26: [(1040, 640), (1092, 445), (1110, 420), (1125, 400), (1145, 385), (1164, 374), (1178, 386), (1190, 393), (1200, 405), (1212, 417), (1222, 424), (1250, 450), (1330, 640)],
  20: [(690, 830), (745, 645), (757, 626), (770, 612), (790, 595), (806, 589), (818, 597), (832, 612), (845, 624), (880, 700), (930, 830)],
}
ORDER = [31, 25, 24, 29, 28, 23, 27, 21, 26, 20]                      # nearest first
row_of = lambda line, x: np.interp(x, *np.array(line, float).T, left=2000, right=2000)
def label(p):
    X = np.arange(p.W)[None, :]; Y = np.arange(p.H)[:, None]; foot = np.interp(X[0], *np.array(FOOT, float).T); p.cls[:] = SKY
    for k in ORDER[::-1]: p.cls[(Y > row_of(LINES[k], X[0])) & (Y <= foot)] = k
    p.cls[Y*np.ones_like(X) > foot] = SNOW
# The painted edge isn't quite where the lines above put it: move the skyline to where dark sky meets bright snow, column by column.
def snap(p):
    L = lab_of(cv2.GaussianBlur(p.small, (0, 0), 1.))[..., 0]; sky = p.cls == SKY
    for x in range(p.W):
        ys = np.where(sky[:, x])[0]; y = ys.max(); a = np.arange(y-9, y+10)
        if 135 < x < 1590: d = L[a+2, x]-L[a-2, x]; y2 = a[int(np.argmax(d*np.exp(-((a-y)/7.)**2)))]; p.cls[y2:y+10, x][p.cls[y2:y+10, x] == SKY] = p.cls[min(y+11, p.H-1), x]; p.cls[y-10:y2, x] = SKY
BLOCKS = {"main": [[(0, 528), (60, 522), (200, 575), (240, 600), (240, 640), (292, 700), (332, 765), (332, 830), (212, 850), (312, 880), (312, 930), (345, 920), (372, 1080), (395, 1165), (425, 1165), (470, 1215), (548, 1212), (568, 1230), (562, 1372), (440, 1409), (520, 1409), (0, 1409)], [(262, 1310), (345, 1300), (440, 1330), (520, 1409), (262, 1409)], [(1500, 606), (1600, 606), (1600, 1409), (1130, 1409), (1130, 1370), (1240, 1250), (1195, 1290), (1170, 1180), (1230, 1100), (1222, 840), (1290, 760), (1420, 690), (1470, 690)], [(752, 1335), (795, 1262), (840, 1225), (862, 1225), (890, 1270), (975, 1268), (1000, 1290), (1022, 1335), (900, 1345), (790, 1345)], [(570, 1218), (590, 1215), (650, 1380), (650, 1409), (585, 1409), (585, 1300)]],
  "pale": [[(385, 930), (405, 930), (440, 1030), (530, 1190), (470, 1200), (440, 1210), (372, 1100), (410, 1060), (370, 990)], [(496, 950), (512, 950), (552, 1130), (560, 1200), (535, 1200)], [(622, 1005), (660, 1005), (664, 1152), (636, 1152), (640, 1090), (618, 1062)], [(1170, 1100), (1260, 1085), (1240, 1275), (1175, 1225)]]}
def tree_mask(p, W=3200):
    """How much each spot belongs to a tree, 0..1: everything much darker than the snow and sky round it."""
    H = round(W*p.H/1600); im = cv2.GaussianBlur(cv2.resize(p.full, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32), (0, 0), 1.0); v = im[..., 0]*.7+im[..., 1]*.3
    s = cv2.resize(v, (400, round(p.H/4)), interpolation=cv2.INTER_AREA); loc = percentile_filter(s, 72, size=(23, 31)); mid = gaussian_filter(np.median(s[:, 165:285], axis=1), 6); y = np.arange(s.shape[0])/s.shape[0]*p.H; low = smooth(880, 960, y)[:, None]
    bg = cv2.resize(gaussian_filter(np.maximum(loc, np.repeat(mid[:, None], 400, 1)*low*.93), 3).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); r = v/np.maximum(bg, 1)
    k = W/1600; m = np.zeros_like(r)
    for name, hi in (("pale", .93), ("main", .79)):
        a = np.zeros(r.shape, np.uint8); [cv2.fillPoly(a, [np.round(np.array(q)*k).astype(np.int32)], 1) for q in BLOCKS[name]]; q = cv2.GaussianBlur(r, (0, 0), 2.) if name == "pale" else r; m = np.maximum(m, np.clip((hi-q)/(.12 if name == "main" else .09), 0, 1)*a)
    n, lb, st, _ = cv2.connectedComponentsWithStats((m > .4).astype(np.uint8)); small = st[:, 4] < 60; m[small[lb]] = 0                       # specks and cracks in the paint are not twigs
    return m
STARS = [(813, 407, 21), (187, 76, 7), (231, 89, 7), (259, 119, 9), (316, 87, 7), (1118, 241, 7), (1400, 122, 8), (457, 269, 7)]
def find_star(p, x, y, r):
    f = p.full.shape[1]/1600; q = p.full[max(0, int((y-14)*f)):int((y+14)*f), int((x-14)*f):int((x+14)*f)].astype(float); w = np.clip(q[..., 2]-60, 0, None); yy, xx = np.mgrid[:q.shape[0], :q.shape[1]]; return max(0, int((y-14)*f))/f+(yy*w).sum()/w.sum()/f, int((x-14)*f)/f+(xx*w).sum()/w.sum()/f
def without(p, m):
    """The land and sky with trees and stars taken away: colours carried in from each side of a gap, within one mountain, and the grain of real paint laid over."""
    K = p.K; gone = (cv2.resize(m, (p.W, p.H), interpolation=cv2.INTER_AREA) > .1).astype(np.uint8)
    L = lab_of(p.small)[..., 0]; med = cv2.medianBlur(np.clip(L*3, 0, 255).astype(np.uint8), 41)/3.; near = np.zeros_like(gone); [cv2.fillPoly(near, [np.array(q, np.int32)], 1) for q in BLOCKS["main"]]; gone |= ((L < med-4.5) & (near > 0)).astype(np.uint8)      # twigs too faint for the mask
    gone = cv2.dilate(gone, cv2.getStructuringElement(2, (9, 9)))
    n, lb, cs, _ = cv2.connectedComponentsWithStats(1-gone, connectivity=4); gone[(cs[:, 4] < 2600)[lb]] = 1      # islands between the twigs
    st = []
    for x, y, r in STARS: sy, sx = find_star(p, x, y, r); st.append((sx, sy, r)); cv2.circle(gone, (round(sx), round(sy)), r+2, 1, -1)
    base = p.small.astype(np.float32); low = base.copy(); part = np.select([p.cls == SKY, p.cls == SNOW], [0, 1], 2)
    for q in range(3):
        a = ((part == q) & (gone == 0)).astype(np.float32); need = (part == q) & (gone > 0); acc = np.zeros_like(base); wt = np.zeros(a.shape, np.float32)
        for sg in (3, 6, 12, 24, 48, 96): w = cv2.GaussianBlur(a, (0, 0), sg); c = cv2.GaussianBlur(base*a[..., None], (0, 0), sg)/np.maximum(w, 1e-5)[..., None]; g = np.clip(w*1.6-.25, 0, 1)*(1-wt) if sg < 96 else 1-wt; acc += c*g[..., None]; wt += g
        low[need] = acc[need]
    foot = np.interp(np.arange(p.W), *np.array(FOOT, float).T); y = np.arange(p.H)[:, None]; plain = np.stack([np.median(base[(foot+14).astype(int), np.arange(p.W)][380:1150, c])*np.ones(p.W) for c in range(3)], -1); w = (smooth(foot-130, foot+4, y)*.9*(part == 2)*(gone > 0))[..., None]; low = low*(1-w)+plain[None]*w      # hills darken towards their foot, as they do where no tree stands in front
    low = np.where(gone[..., None] > 0, cv2.GaussianBlur(low, (0, 0), 2.5), low)
    q = np.exp(-((y-foot-2)/9.)**2)[..., None]*(cv2.GaussianBlur(gone.astype(np.float32), (0, 0), 6)[..., None]); low = low*(1-q)+cv2.GaussianBlur(low, (0, 0), 7)*q
    t = copy.copy(p); t.big = p.big.copy(); t.patched = p.patched.copy(); t.cls = np.where(p.cls >= 20, 20, p.cls).astype(np.uint8); t.heal(gone, patch=30, tries=160, reach=330)
    sm = p.small.astype(np.float32); l2 = lab_of(np.where(gone[..., None] > 0, low, sm).clip(0, 255).astype(np.uint8))[..., 0]; med = cv2.medianBlur(np.clip(l2*3, 0, 255).astype(np.uint8), 31)/3.; spot = ((l2 < med-3) & (near > 0) & (gone == 0)).astype(np.uint8); spot = cv2.dilate(spot, cv2.getStructuringElement(2, (7, 7))) & (1-gone)      # the last bits of twig
    m3 = np.stack([cv2.medianBlur(np.where(gone[..., None] > 0, low, sm).clip(0, 255).astype(np.uint8)[..., c], 31) for c in range(3)], -1).astype(np.float32); low = np.where(spot[..., None] > 0, m3, low); gone = gone | spot; print("last bits", int(spot.sum()))
    big = (p.big.shape[1], p.big.shape[0]); hp = t.big.astype(np.float32); hp = np.clip(hp-cv2.GaussianBlur(hp, (0, 0), 7*K), -6, 8); 
    # Behind the trees the snow gets the grain of the snow he painted in the open: hatching on the hills, long quiet strokes on the ice.
    clean = p.big.astype(np.float32); clean = np.clip(clean-cv2.GaussianBlur(clean, (0, 0), 7*K), -16, 22); Y, X = np.mgrid[:big[1], :big[0]]; cl = cv2.resize(p.cls, big, interpolation=cv2.INTER_NEAREST)
    for sel, (x0, y0, x1, y1) in ((cl >= 20, (890, 560, 1150, 800)), (cl == SNOW, (680, 1130, 1130, 1330))):
        x0, y0, x1, y1 = [int(v*K) for v in (x0, y0, x1, y1)]; w, h = x1-x0, y1-y0; ice = sel is not None and y0 > 1000*K; wx, wy = X+14*K*np.sin(Y/(61.*K)+X/(190.*K)), Y+(9 if ice else 26)*K*np.sin(X/(83.*K)+1.3)+5*K*np.sin(X/(31.*K)); u, v = np.abs((wx+w/3) % (2*w)-w).clip(1, w-2), np.abs((wy+h/3) % (2*h)-h).clip(1, h-2); g = cv2.remap(clean.astype(np.float32), (x0+u).astype(np.float32), (y0+v).astype(np.float32), cv2.INTER_LINEAR); hp = np.where(sel[..., None], g*(.45 if ice else .9), hp)
    gb = cv2.GaussianBlur(cv2.resize(gone.astype(np.float32), big), (0, 0), 1.6*K)[..., None]; gb = np.clip(gb*1.7, 0, 1)
    out = p.big*(1-gb)+(cv2.resize(low, big, interpolation=cv2.INTER_CUBIC)+hp*.9)*gb; return np.clip(out, 0, 255).astype(np.uint8), gone, st
def prepare():
    f = f"{HERE}/build/picture.pkl"; p = load(); label(p); snap(p); src = open(os.path.abspath(__file__)).read()
    if os.path.exists(f): d = pickle.load(open(f, "rb"));
    if not os.path.exists(f) or d["src"] != src: m = tree_mask(p); land, gone, st = without(p, m); d = dict(src=src, m=m, land=land, gone=gone, stars=st); pickle.dump(d, open(f, "wb"), protocol=4)
    return p, d
if __name__ == "__main__":
    p, d = prepare(); p.show_labels(); cv2.imwrite(f"{HERE}/build/mask.png", (255-255*cv2.resize(d["m"], (1600, p.H), interpolation=cv2.INTER_AREA)).astype(np.uint8)); cv2.imwrite(f"{HERE}/build/land.png", cv2.resize(d["land"], (1600, p.H), interpolation=cv2.INTER_AREA)); print(d["stars"])
