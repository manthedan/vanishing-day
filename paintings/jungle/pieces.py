"""Cut whole leaves, blades, twigs and trunks out of the painting. Each is straightened along its own spine (base -> tip), so that the page can bend it again in space.
Coordinates: the 1600-wide picture. half: about half the leaf's greatest width. Edges are found by dynamic programming: the strongest colour step near the expected outline."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
from scipy.interpolate import splprep, splev
from scipy import ndimage
L = []                                                                 # name, group, half, z, spine, options
def leaf(group, z, half, *pts, **o): L.append(dict(g=group, z=z, half=half, pts=pts, **o))
# ---- grey-green sword leaves and the plume grass
for h, q in [(21, [(152,800),(140,690),(116,597),(82,530),(42,447)]), (20, [(168,740),(156,640),(150,560),(163,505),(189,440)]), (22, [(176,740),(190,660),(218,590),(262,542),(300,494)]), (21, [(172,785),(205,705),(262,650),(335,607),(395,593),(447,595)]), (9, [(192,570),(218,545),(250,515),(297,489)])]: leaf("sword", 6.2, h, *q)
leaf("plume", 6.15, 64, (86,440), (246,392), mask="plume", poly=[(80,455),(84,400),(110,360),(150,338),(200,336),(228,350),(232,362),(250,385),(250,410),(238,440),(215,432),(170,418),(130,428),(95,445)])
leaf("plume", 6.05, 72, (214,494), (376,478), mask="plume", poly=[(208,500),(225,460),(232,420),(262,396),(300,388),(330,400),(365,425),(362,470),(380,505),(378,545),(350,515),(310,480),(260,478),(225,500)])
# ---- long blades of the foreground
for h, q in [(27, [(16,1180),(24,1090),(42,990),(66,910),(85,830),(105,763)]), (22, [(106,1190),(118,1140),(138,1050),(157,940),(168,850),(200,745)]), (18, [(168,1185),(187,1100),(192,1000),(188,900),(190,810),(207,750)]), (19, [(112,1150),(120,1060),(118,960),(98,880),(60,800),(8,728)]),
  (13, [(206,860),(215,795),(238,735),(270,690),(295,655),(325,633)]), (12, [(224,850),(237,790),(265,732),(310,687),(363,665)]), (30, [(214,1190),(220,1130),(232,1080),(262,1000),(290,955)]), (28, [(730,1276),(770,1180),(825,1090),(890,1035),(945,998),(985,966)]), (24, [(880,1276),(905,1180),(935,1090),(975,1025),(1013,985),(1033,934)]),
  (17, [(962,1272),(990,1190),(1004,1110),(1022,1058),(1050,1010),(1080,966)]), (17, [(1078,1092),(1098,1040),(1120,985),(1135,950),(1151,928)])]: leaf("blade", 4.5, h, *q)
# ---- arching fronds behind the tiger
for h, q in [(11, [(745,860),(775,795),(820,745),(880,717),(935,712),(965,735),(990,770)]), (9, [(760,860),(800,812),(870,785),(940,780),(1000,805),(1050,845)]), (10, [(770,850),(820,798),(880,772),(950,765),(1000,790),(1030,815)]), (11, [(738,703),(765,745),(800,782),(835,822),(858,870)])]: leaf("arch", 6.7, h, *q)
# ---- broad leaves
for h, z, q in [(36, 7.4, [(488,408),(505,440),(525,475),(554,511)]), (26, 7.3, [(470,541),(510,543),(550,550),(586,560)]), (26, 7.3, [(572,656),(610,666),(640,680),(679,687)]), (26, 7.6, [(708,196),(760,195),(800,199),(842,204)]), (15, 7.7, [(696,205),(715,177),(745,160),(775,150)]), (32, 7.4, [(760,306),(790,276),(840,272),(875,290),(898,314)]), (29, 7.4, [(765,345),(800,345),(850,355),(897,374)]),
  (28, 8.2, [(963,375),(1010,375),(1060,378),(1112,385)]), (27, 7.2, [(738,566),(728,600),(724,635),(743,674)]), (27, 7.1, [(766,613),(766,645),(785,680),(814,706)]), (28, 7.1, [(815,623),(822,660),(845,695),(874,723)]), (26, 7.5, [(843,498),(880,505),(920,518),(956,533)]), (27, 7.4, [(893,612),(905,640),(935,665),(973,680)]), (23, 7.5, [(960,625),(975,650),(1010,675),(1050,686)]),
  (28, 7.2, [(430,535),(450,565),(475,592),(511,610)]), (22, 7.8, [(414,470),(400,510),(408,545),(434,572)]), (18, 7.6, [(950,690),(975,702),(1005,722),(1036,747)]), (17, 7.6, [(1090,678),(1120,665),(1145,658),(1173,646)]), (27, 7.4, [(1062,688),(1085,715),(1110,740),(1141,764)]), (30, 7.4, [(1156,503),(1190,520),(1225,545),(1264,577)])]: leaf("broad", z, h, *q)
# ---- the great dark leaves in the corner
for h, q in [(58, [(1304,1087),(1262,1048),(1205,1005),(1143,965)]), (42, [(1314,1090),(1350,1050),(1420,1010),(1490,1002),(1557,1012)]), (40, [(1370,1062),(1430,1072),(1500,1098),(1581,1131)]), (58, [(1310,1156),(1365,1142),(1450,1146),(1576,1171)]), (66, [(1292,1142),(1200,1134),(1100,1125),(1010,1105)]), (40, [(1330,1208),(1390,1230),(1470,1243),(1572,1272)]), (44, [(1290,1222),(1200,1230),(1090,1243),(980,1268)])]: leaf("dark", 3.75, h, *q)
# ---- leaflets of the red and green sprigs
for h, q in [(12, [(395,996),(405,960),(412,913)]), (11, [(430,948),(432,905),(437,869)]), (13, [(363,1053),(370,1010),(384,961)]), (11, [(340,1117),(340,1070),(345,1032)]), (14, [(312,1177),(313,1130),(319,1084)]), (13, [(420,1101),(428,1060),(448,1025)]), (14, [(397,1151),(400,1105),(412,1062)]), (16, [(404,1167),(440,1140),(481,1113)]), (12, [(469,1056),(505,1042),(541,1015)]),
  (13, [(429,1111),(460,1090),(493,1065)]), (16, [(356,1238),(395,1215),(438,1196)]), (12, [(318,1190),(333,1207),(347,1236)]), (11, [(707,1033),(740,1037),(781,1048)]), (11, [(671,1073),(715,1071),(758,1083)]), (13, [(653,1108),(695,1110),(738,1128)]), (13, [(650,1138),(690,1138),(735,1150)]), (14, [(645,1160),(685,1164),(727,1181)]), (15, [(632,1194),(670,1195),(714,1208)]),
  (15, [(625,1215),(665,1225),(702,1251)]), (13, [(619,1238),(655,1250),(694,1271)]), (13, [(637,1145),(622,1110),(621,1064)]), (13, [(621,1184),(610,1140),(597,1104)]), (12, [(615,1217),(600,1180),(595,1144)]), (13, [(605,1242),(588,1200),(587,1160)]), (13, [(638,1117),(630,1085),(646,1043)]), (13, [(650,1090),(655,1050),(668,1009)]), (13, [(676,1050),(685,1020),(698,993)]), (15, [(593,1276),(577,1240),(558,1199)]),
  (13, [(609,918),(645,926),(693,946)]), (12, [(667,908),(695,918),(721,941)]), (11, [(699,899),(720,910),(743,928)]), (14, [(575,917),(600,888),(629,870)]), (10, [(630,901),(650,882),(671,867)]), (10, [(669,899),(690,886),(707,872)]), (12, [(478,870),(500,880),(515,920)])]: leaf("sprig", 4.1, h, *q)
# ---- lance leaves on the right
for h, q in [(13, [(1400,600),(1430,580),(1459,553)]), (11, [(1457,440),(1500,449),(1536,456)]), (14, [(1465,446),(1475,490),(1494,523)]), (11, [(1394,664),(1435,672),(1481,680)]), (12, [(1410,683),(1445,698),(1488,706)]), (16, [(1404,690),(1430,722),(1480,745)]), (12, [(1455,658),(1500,655),(1548,667)]), (13, [(1478,614),(1510,640),(1557,670)]), (13, [(1408,642),(1445,632),(1479,612)]),
  (16, [(1264,618),(1290,645),(1337,667)]), (17, [(1218,556),(1226,600),(1247,640)]), (15, [(1268,660),(1290,690),(1327,727)]), (14, [(1522,503),(1540,535),(1560,570)]), (14, [(1524,502),(1562,528),(1600,545)]), (12, [(1237,265),(1265,262),(1298,247)]), (12, [(1282,283),(1315,275),(1357,279)]), (13, [(1406,238),(1440,232),(1490,240)]), (13, [(1150,250),(1158,280),(1185,300)]), (15, [(1420,245),(1428,280),(1445,305)]), (13, [(1436,250),(1460,265),(1484,297)]), (14, [(1410,240),(1412,275),(1424,310)])]: leaf("lance", 7.1, h, *q)
# ---- hands of dark leaves, whole
for z, a, b, h, pl in [(7.2, (1290,30), (1300,82), 45, [(1262,30),(1290,34),(1318,34),(1322,78),(1300,82),(1262,74)]), (7.2, (1330,42), (1372,78), 42, [(1316,42),(1345,36),(1390,50),(1384,56),(1352,56),(1372,80),(1340,78),(1318,62)]), (7.2, (1376,0), (1396,46), 34, [(1370,0),(1426,0),(1428,36),(1408,40),(1386,50),(1370,28)]), (7.2, (1520,70), (1545,152), 42, [(1508,95),(1520,86),(1545,58),(1548,64),(1530,95),(1556,130),(1545,155),(1526,150),(1506,128)]), (7.2, (1447,116), (1490,160), 48, [(1438,120),(1452,110),(1462,98),(1492,96),(1490,106),(1462,114),(1508,132),(1500,140),(1468,130),(1474,150),(1456,170),(1440,150)]),
  (7.2, (1487,192), (1536,250), 46, [(1482,190),(1500,184),(1556,192),(1550,200),(1512,202),(1562,232),(1556,256),(1530,242),(1505,262),(1488,232)]), (7.2, (1283,284), (1330,330), 46, [(1276,284),(1360,310),(1358,318),(1335,310),(1338,340),(1310,322),(1302,340),(1288,322)]), (7.2, (1272,332), (1280,408), 42, [(1254,360),(1270,330),(1332,360),(1318,368),(1306,366),(1310,405),(1288,392),(1276,412),(1258,402)]), (7.0, (1395,484), (1405,560), 40, [(1370,500),(1395,482),(1406,492),(1450,555),(1430,548),(1410,556),(1388,560),(1370,535)]), (7.2, (1112,150), (1128,226), 34, None)]:
  if pl: leaf("hand", z, h, a, b, mask="dark", poly=pl)
# ---- yellow sprays
for z, h, a, b, m, pl in [(8.0, 40, (440,205), (470,372), "yellow", [(402,240),(440,205),(452,210),(500,260),(500,300),(486,345),(476,372),(448,358),(424,318),(410,280)]), (7.9, 42, (452,212), (545,332), "yellow", [(440,205),(470,215),(560,240),(575,265),(552,335),(525,330),(500,285),(470,250)]), (7.9, 26, (447,168), (548,212), "yellow", [(436,165),(470,158),(560,186),(566,226),(530,224),(480,196)]), (7.9, 34, (560,118), (468,112), "yellow", [(470,95),(520,72),(612,72),(632,112),(610,140),(560,150),(490,140)]),
  (7.8, 40, (690,221), (945,250), "yellow", [(690,205),(780,205),(860,212),(950,240),(948,290),(900,275),(845,262),(790,252),(740,240)]), (8.4, 44, (228,72), (368,20), "yellow", [(222,80),(250,20),(300,0),(345,0),(378,22),(360,48),(340,84),(280,86)]), (8.4, 28, (332,250), (425,222), "yellow", [(332,240),(360,222),(430,212),(430,235),(395,275),(365,275),(345,255)]), (8.4, 20, (126,243), (190,212), "yellow", [(124,240),(140,215),(192,200),(192,240),(160,252)]), (8.4, 30, (165,64), (232,8), "yellow", [(160,70),(168,10),(195,0),(240,0),(236,40),(212,60),(185,85)])]: leaf("spray", z, h, a, b, mask=m, poly=pl)
# ---- the red bush
for h, q in [(20, [(1246,752),(1300,770),(1350,795),(1392,820)]), (22, [(1290,728),(1340,752),(1403,790)]), (17, [(1408,728),(1440,760),(1466,786)]), (15, [(1452,722),(1500,730),(1540,746)]), (17, [(1455,678),(1500,700),(1542,727)]), (15, [(1393,592),(1370,582),(1343,578)]), (15, [(1408,563),(1385,568),(1366,576)]), (15, [(1400,608),(1435,612),(1470,616)]), (15, [(1378,628),(1410,632),(1450,636)])]: leaf("red", 13.5, h, *q, mask="red")
leaf("fern", 12.5, 58, (1566,838), (1545,618), mask="fern", poly=[(1500,820),(1505,640),(1530,610),(1575,620),(1600,640),(1600,840)])
# ---- trunks, branches, stems (cut from end to end: no taper)
for g, z, h, q in [("moss", 8.6, 38, [(330,330),(240,215),(150,105),(60,0)]), ("moss", 9.6, 25, [(70,440),(42,250),(20,30)]), ("bark", 9.2, 22, [(605,640),(612,520),(620,400),(640,300),(682,180)]), ("bark", 9.4, 25, [(318,245),(345,140),(368,66)]), ("limb", 7.6, 20, [(700,108),(800,108),(900,122),(1060,142),(1230,146)]), ("limb", 7.5, 12, [(912,205),(950,262),(1040,332),(1110,380),(1160,428)]), ("limb", 7.5, 13, [(1360,190),(1450,232),(1520,265),(1598,316)]),
  ("pale", 14., 12, [(1148,680),(1150,600),(1152,500)]), ("pale", 15., 26, [(672,690),(668,600),(664,500)]), ("pale", 13., 14, [(1052,840),(1052,780),(1054,715)]), ("twig", 7.3, 9, [(745,490),(800,552),(900,585),(1010,612),(1096,688)]), ("twig", 7.4, 9, [(642,335),(720,335),(778,350)]), ("stem", 4.1, 8, [(608,1276),(630,1165),(660,1095),(700,1040),(742,993)]), ("stem", 4.15, 9, [(370,1210),(410,1130),(450,1065),(500,1000),(530,965)])]: leaf(g, z, h, *q, cut=True)
# ---- tufts of slope grass: many strands in one piece, with points cut along the strands
for h, q in [(30, [(1236,1000),(1258,930),(1296,860)]), (30, [(1330,970),(1352,900),(1392,840)]), (30, [(1395,960),(1425,890),(1466,840)]), (30, [(1535,1100),(1540,1000),(1566,905)]), (28, [(1470,985),(1490,920),(1530,858)]), (24, [(1088,960),(1096,900),(1110,860)]), (30, [(850,1276),(862,1180),(890,1090)]), (30, [(282,1190),(300,1090),(338,1000)])]: leaf("tuft", 8., h, *q, tuft=True)

def spline(pts, n):
    q = np.array(pts, float)
    if len(q) == 2: t = np.linspace(0, 1, n)[:, None]; c = q[0]*(1-t)+q[1]*t
    else:
        tck, _ = splprep(q.T, s=0, k=min(3, len(q)-1)); d = np.array(splev(np.linspace(0, 1, 2000), tck)).T; s = np.r_[0, np.cumsum(np.hypot(*np.diff(d, axis=0).T))]; t = np.linspace(0, s[-1], n); c = np.stack([np.interp(t, s, d[:, k]) for k in (0, 1)], 1)
    g = np.gradient(c, axis=0); g = cv2.blur(g.astype(np.float32), (1, 9)); g /= np.linalg.norm(g, axis=1, keepdims=True); return c, np.stack([-g[:, 1], g[:, 0]], 1), np.hypot(*np.diff(c, axis=0).T).sum()
def fit(c):                                                            # one cubic Bezier through the spine, for the page
    t = np.linspace(0, 1, len(c)); B = np.stack([(1-t)**3, 3*t*(1-t)**2, 3*t*t*(1-t), t**3], 1); r = c-B[:, [0]]*c[0]-B[:, [3]]*c[-1]; m, *_ = np.linalg.lstsq(B[:, 1:3], r, rcond=None); return np.stack([c[0], m[0], m[1], c[-1]])
@njit(cache=True)
def _trace(cost, turn=4.):                                             # cheapest path down the rows, moving at most 2 columns a row
    n, k = cost.shape; D = np.full((n, k), 1e9); P = np.zeros((n, k), np.int64); D[0] = cost[0]; r = np.zeros(n)
    for i in range(1, n):
        for j in range(k):
            for s in range(-2, 3):
                o = j+s
                if 0 <= o < k:
                    c = D[i-1, o]+abs(s)*turn
                    if c < D[i, j]: D[i, j] = c; P[i, j] = o
            D[i, j] += cost[i, j]
    j = int(D[-1].argmin())
    for i in range(n-1, -1, -1): r[i] = j; j = P[i, j]
    return r
def soft(a, n): return cv2.GaussianBlur(cv2.copyMakeBorder(a.astype(np.float32).reshape(len(a), -1), 2*n, 2*n, 0, 0, cv2.BORDER_REPLICATE), (1, n), 0)[2*n:-2*n]
def profiles(U, kind):                                                 # the shapes a cut leaf can have: widths along the spine, greatest = 1
    u = np.clip(U, .0005, .9995)
    if kind == "cut": return [a+(b-a)*u for a in (.55, .7, .85, 1., 1.15, 1.35) for b in (.55, .7, .85, 1., 1.15, 1.35)]
    out = [s*np.sin(np.pi*u**p)**q for p in (.45, .55, .65, .8, 1., 1.2) for q in (.5, .7, .9, 1.15) for s in (.45, .55, .65, .75, .85, .95, 1.05, 1.15, 1.28)] if kind != "blade" else []
    if kind == "blade": out = [s*(1-u**k)**r*np.minimum(1, .62+u/b*.38) for k in (1., 1.5, 2.2, 3.5) for r in (.6, .8, 1.) for b in (.1, .35, .6) for s in (.4, .5, .6, .7, .8, .92, 1.05, 1.2)]
    return out
def edge(img, side, U, half, kind, thr=13.):
    """img: (u, v, 3) straightened Lab. How far the leaf reaches from its spine on one side, for every u: the clean profile whose rim lies best on a real colour step, with the leaf's own colour inside; then it may give a little."""
    n, m, _ = img.shape; mid = m//2; g = np.sqrt(((np.roll(img, -2, 1)-np.roll(img, 2, 1))**2*[.8, 1, 1]).sum(2)); g = cv2.GaussianBlur(g.astype(np.float32), (0, 0), sigmaX=1.1, sigmaY=2.2); pick = (lambda a: a[:, mid:]) if side > 0 else (lambda a: a[:, mid::-1]); line, flesh = pick(g), pick(img); k = min(line.shape[1], mid)-3; line, flesh = np.minimum(line[:, :k], 24.), flesh[:, :k]
    W = np.maximum(3, (half*.45*np.clip(np.sin(np.pi*np.clip(U, .05, .95)), .3, 1)).astype(int)); W = np.minimum(W, k-1); core = np.stack([np.median(flesh[i, 1:W[i]+1:max(1, W[i]//12)], axis=0) for i in range(0, n, 4)]); core = np.repeat(core, 4, 0)[:n]; core = soft(core, 41); d = np.sqrt(((flesh-core[:, None])**2*[.55, 1.5, 1.1]).sum(2)); d = cv2.GaussianBlur(d.astype(np.float32), (0, 0), sigmaX=.8, sigmaY=2.); R = np.cumsum(np.clip(d-thr, -.35, 14), 1)*(.45*20/max(half, 8)); cost = -line*.9+R
    wt = np.clip(np.sin(np.pi*np.clip(U, 0, 1)), .15, 1); best, bp = 1e9, None
    for P in profiles(U, kind):
        r = np.clip(P*half, 0, k-1); c = (cost[np.arange(n), r.astype(int)]*wt).sum()/wt.sum()+2.2*abs(np.log(max(r.max(), 1)/half))
        if c < best: best, bp = c, r
    r = _trace((cost+(.9 if kind == "cut" else 1.6)*(20/max(8, half))**1.2*np.maximum(0, np.abs(np.arange(k)[None]-bp[:, None])-.04*half)**2).astype(np.float64), 6.); r = soft(cv2.medianBlur(r.astype(np.float32)[:, None], 5), 11)[:, 0]; return np.clip(r, bp*.72-1, bp*1.2+2)

def heal(img, m, T=15.):                                                # bits of other leaves that cross a long blade: painted over with the blade's own paint from a little further along
    n = len(img); lab = lab_of(cv2.GaussianBlur(img, (0, 0), 1.3)); core = np.zeros((n, 3), np.float32); last = None
    for u in range(n):
        k = np.where(m[u])[0]
        if len(k) > 3: a, b = k[0], k[-1]; w = (b-a)*.22; last = np.median(lab[u, int(a+w):int(b-w)+1], 0)
        if last is not None: core[u] = last
    k = max(9, n//3)|1; core = np.stack([ndimage.median_filter(core[:, c], size=k, mode="nearest") for c in range(3)], 1); core = soft(core, max(5, n//8)|1)
    bad = (np.sqrt((((lab-core[:, None])*[.85, 1.1, 1.])**2).sum(2)) > T) & m; bad = cv2.morphologyEx(bad.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); bad = cv2.dilate(bad, np.ones((7, 5), np.uint8)); c, lb, st, _ = cv2.connectedComponentsWithStats(bad); out = img.astype(np.float32); done = 0
    for i in range(1, c):
        x, y, w, h, area = st[i]
        if area < 40: continue
        us, vs = np.where(lb == i); best = (1e9, 0)
        for d in list(range(-n+h, n-h, 4)):
            u2 = us+d
            if abs(d) < h*.6+4 or u2.min() < 4 or u2.max() > n-5: continue
            j = (bad[u2, vs] > 0) | ~m[u2, vs]; q = j.mean()*100+abs(d)/n*6+np.abs(core[us]-core[u2]).mean()
            if q < best[0]: best = (q, d)
        if best[0] > 60: continue
        d = best[1]; src = img[us+d, vs].astype(np.float32); ok = (bad[us+d, vs] == 0) & m[us+d, vs]; base = src[ok].mean(0) if ok.any() else src.mean(0); src[~ok] = base; near = cv2.dilate((lb == i).astype(np.uint8), np.ones((17, 17), np.uint8)).astype(bool) & (bad == 0) & m
        if near.sum() > 20: src += (img[near].mean(0)-src.mean(0))*.8
        out[us, vs] = src; done += 1
    a = cv2.GaussianBlur(bad.astype(np.float32), (0, 0), 1.6)[..., None]; return np.clip(img*(1-a)+out*a, 0, 255).astype(np.uint8) if done else img

def cut(p, q, i, px=2.1, maxu=900, maxv=250):
    fk = p.full.shape[1]/1600; c, nrm, length = spline(q["pts"], 400); pad = 1. if q.get("mask") else 1.45; hw = q["half"]*pad; e = 0 if q.get("cut") or q.get("tuft") else .03      # a little room past base and tip
    f = min(px, maxu/length, maxv/(2*hw), fk); nu, nv = int(length*(1+2*e)*f)//2*2, max(12, int(2*hw*f)//2*2); t = np.linspace(-e, 1+e, nu)*399; ti = np.clip(t, 0, 399); C = np.stack([np.interp(ti, np.arange(400), c[:, k]) for k in (0, 1)], 1); N = np.stack([np.interp(ti, np.arange(400), nrm[:, k]) for k in (0, 1)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True)
    T = np.stack([N[:, 1], -N[:, 0]], 1); C = C+T*((t-ti)/399*length)[:, None]; v = ((np.arange(nv)+.5)/nv*2-1)*hw; X = (C[:, 0:1]+N[:, 0:1]*v[None])*fk; Y = (C[:, 1:2]+N[:, 1:2]*v[None])*fk
    x0, y0 = int(max(0, X.min()-9)), int(max(0, Y.min()-9)); src = p.full[y0:int(Y.max()+10), x0:int(X.max()+10)]; src = cv2.GaussianBlur(src, (0, 0), .42*fk/f) if fk/f > 1.3 else src; img = cv2.remap(src, (X-x0).astype(np.float32), (Y-y0).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); U = np.clip(t/399, 0, 1); lab = lab_of(cv2.GaussianBlur(img, (0, 0), 1.2)); v2 = np.abs(v)
    if q.get("mask"):
        m = np.ones((nu, nv), bool)
        if q.get("poly"): pm = np.zeros((p.H, p.W), np.uint8); cv2.fillPoly(pm, [np.array(q["poly"], np.int32)], 255); m = cv2.remap(cv2.GaussianBlur(pm, (0, 0), 1), (X/fk).astype(np.float32), (Y/fk).astype(np.float32), cv2.INTER_LINEAR) > 128
        a, b, l = lab[..., 1], lab[..., 2], lab[..., 0]; kind = q["mask"]
        if kind == "red": k = (a > 17) & (a > b*.55)
        elif kind == "dark": bg = np.median(lab[m], 0); k = (np.hypot(a-3, b-4) > 6.5) | (l < 22)
        elif kind == "yellow": k = (b > 19.5) & (l > 24+0*b)
        elif kind == "plume": k = (l > 41) & (b < 24) & (b > 3)
        elif kind == "fern": loc = cv2.GaussianBlur(l, (0, 0), 14); k = ((l > loc+1.5) & (b > 20)) | (a > 9)
        m = (m & k).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8); m = np.isin(lb, np.where(st[:, 4] > .0012*m.size)[0]) & (lb > 0)
    elif q.get("tuft"):
        r = np.random.default_rng(i); m = np.zeros((nu, nv), bool); uu = np.linspace(0, 1, nu)
        for s in range(34): w = r.uniform(.035, .075); x0 = r.uniform(-.9, .9); tip = r.uniform(.45, 1.) if s > 4 else r.uniform(.85, 1.); bend = r.uniform(-.25, .25); half = w*np.clip((tip-uu)/tip, 0, 1)**.55*(.8+.2*np.sin(uu*3)); ctr = x0*(.62+.38*uu)+bend*uu**2; m |= np.abs(v[None]/hw-ctr[:, None]) < half[:, None]
    else:
        kind = "cut" if q.get("cut") else "blade" if q["g"] in ("sword", "blade", "arch") else "leaf"; lab2 = lab_of(cv2.bilateralFilter(img, 9, 24, 4)); a, b = [edge(lab2, d, U, q["half"]*f, kind, q.get("thr", 13.)) for d in (1, -1)];
        if kind != "cut":                                              # one clean stroke of the scissors: a long blade is stretched a lot on the page, and every small step in its rim would show
            k = max(5, nu//(12 if kind == "blade" else 34))|1; tip = np.clip((1.012-t/399)/(.09 if kind == "blade" else .05), 0, 1)**.75; a, b = [soft(r, k)[:, 0]*tip for r in (a, b)]
        vv = (np.arange(nv)-nv//2)[None]
        m = (vv < a[:, None]) & (vv > -b[:, None]) & ((a+b)[:, None] > 1.4)
        if not q.get("cut"): m &= ((t/399 > -.012) & (t/399 < 1.012))[:, None]
        if kind == "blade": img = heal(heal(img, m), m, 11.)
    m = m.astype(np.uint8); er = cv2.erode(m, np.ones((5, 5), np.uint8)) if m.mean() > .12 and not q.get("mask") else cv2.erode(m, np.ones((3, 3), np.uint8)); er = er if er.sum() > 30 else m
    _, lb = cv2.distanceTransformWithLabels(1-er, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(er > 0); lut = np.zeros((lb.max()+1, 3), np.uint8); lut[lb[ys, xs]] = img[ys, xs]; rgb = np.where(er[..., None] > 0, img, lut[lb]); al = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .9)
    if q.get("cut"): al[:2] = al[2]; al[-2:] = al[-3]
    mean = img[m > 0].mean(0)[::-1]; B = fit(C); return dict(xy=((X/fk)[m > 0].astype(np.int32), (Y/fk)[m > 0].astype(np.int32)), img=np.dstack([rgb, enc(al)]), g=q["g"], half=hw, bez=np.round(B, 1).tolist(), z=q["z"], len=float(np.hypot(*np.diff(C, axis=0).T).sum()), rgb=[round(float(x), 1) for x in mean], cut=bool(q.get("cut")))

def pack(cells, W=2048):
    """Shelves of straightened pieces, spine running to the right. Returns the sheet and each piece's place in it."""
    order = sorted(range(len(cells)), key=lambda i: -cells[i]["img"].shape[1]); x = y = row = 0; pos = {}
    shelves = []                                                       # [y, height, x used]
    for i in order:
        w, h = cells[i]["img"].shape[0]+4, cells[i]["img"].shape[1]+4
        for s in shelves:
            if s[2]+w <= W and h <= s[1]: pos[i] = (s[2]+2, s[0]+2); s[2] += w; break
        else: pos[i] = (2, y+2); shelves.append([y, h, w]); y += h
    H = -(-y//4)*4; sheet = np.zeros((H, W, 4), np.uint8)
    for i, c in enumerate(cells): im = c["img"].transpose(1, 0, 2); (a, b), (h, w) = pos[i], im.shape[:2]; big = cv2.copyMakeBorder(im, 2, 2, 2, 2, cv2.BORDER_REPLICATE); big[[0, 1, -1, -2], :, 3] = 0; sheet[b-2:b+h+2, a-2:a+w+2] = big
    return sheet, [[pos[i][0], pos[i][1], c["img"].shape[0], c["img"].shape[1]] for i, c in enumerate(cells)]

if __name__ == "__main__":
    p = Painting("jungle", "surprise.jpg", crop=(.003, .003, .997, .997), hor=630, hw=1.8, eye=1.6); cells = [cut(p, q, i) for i, q in enumerate(L)]; sheet, pos = pack(cells); print(len(cells), "pieces", sheet.shape)
    a = sheet[..., 3:]/255.; v = (np.array([150, 60, 160])*(1-a)+sheet[..., :3]*a).astype(np.uint8)
    for i, (x, y, w, h) in enumerate(pos): cv2.putText(v, f"{i}{cells[i]['g'][:2]}", (x+3, y+12), 0, .42, (0, 0, 0), 3); cv2.putText(v, f"{i}{cells[i]['g'][:2]}", (x+3, y+12), 0, .42, (255, 255, 255), 1)
    for k in range(0, sheet.shape[0], 1100): cv2.imwrite(f"{p.build}/pieces{k//1100}.png", v[k:k+1100])
