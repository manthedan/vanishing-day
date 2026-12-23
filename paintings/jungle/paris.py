"""What stands outside the hothouse: pieces of Rousseau's own Paris, from 'Myself: Portrait-Landscape' (1890, National Gallery Prague). Coordinates: that picture at 1300 px wide.
Each piece is stored like a leaf: foot at the left, head at the right."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pieces import *
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
ME = [(535,565),(545,548),(560,530),(580,505),(612,488),(645,481),(690,482),(720,488),(752,484),(755,494),(738,508),(715,525),(722,545),(730,558),(726,572),(718,582),(719,610),(715,640),(722,655),(760,662),(790,672),(803,690),(815,720),(840,780),(862,830),(880,875),(886,900),(872,924),(845,930),(818,928),(790,925),(785,960),(790,1000),(795,1040),(792,1066),(770,1076),(772,1140),(770,1220),(768,1330),(764,1420),(762,1472),(785,1505),(805,1530),(808,1545),(790,1553),(750,1545),(715,1525),(690,1507),(665,1505),(665,1440),(664,1320),(660,1400),(655,1500),(650,1512),(630,1535),(610,1565),(595,1582),(565,1588),(550,1578),(548,1550),(552,1510),(562,1480),(566,1430),(564,1330),(560,1240),(553,1140),(550,1090),(545,1077),(528,1072),(533,1088),(522,1130),(510,1138),(490,1230),(482,1236),(476,1228),(480,1205),(490,1165),(484,1135),(474,1118),(470,1090),(473,1060),(474,1000),(473,930),(476,860),(485,800),(500,745),(515,700),(526,681),(570,668),(606,655),(608,640),(605,618),(592,605),(590,580),(560,575)]
GAP = [(662,1100),(669,1100),(671,1240),(674,1330),(671,1400),(667,1506),(655,1506),(657,1400),(660,1320),(659,1200)]
def hand(m):                                                            # below the hand only the brush itself
    h, w = m.shape; y, x = np.mgrid[:h, :w]/1.15+np.array([474, 462])[:, None, None]; far = (x < 545) & (y > 1137); on = np.abs((x-512)*(1234-1110)-(480-512)*(y-1110))/np.hypot(124, 32) < 4.5; m[far & ~on] = 0; return m
def cutout(img, k, box, poly=None, sky=None, scale=1., soft_=.8, grow=9, extra=None, least=.0006):
    """A thing cut out of the picture. poly: its outline, tidied by GrabCut within `grow` px. sky: instead keep all that is not the colour of the sky above it."""
    x0, y0, x1, y1 = box; a = img[int(y0*k):int(y1*k), int(x0*k):int(x1*k)]; a = cv2.resize(a, None, fx=scale/k, fy=scale/k, interpolation=cv2.INTER_AREA); h, w = a.shape[:2]
    if poly is not None:
        q = np.round((np.array(poly, float)-[x0, y0])*scale).astype(np.int32); m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [q], 1); g = int(grow*scale)|1; ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (g, g)); tri = np.where(cv2.erode(m, ker) > 0, 1, np.where(cv2.dilate(m, ker) > 0, np.where(m > 0, 3, 2), 0)).astype(np.uint8)
        cv2.grabCut(a, tri, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); m = ((tri == 1) | (tri == 3)).astype(np.uint8); m = cv2.medianBlur(m, 5)
    else: m = sky(a, lab_of(cv2.GaussianBlur(a, (0, 0), .8))).astype(np.uint8)
    if extra is not None: m = extra(m, a)
    n, lb, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8); m = np.isin(lb, 1+np.where(st[1:, 4] > least*m.size)[0]).astype(np.uint8)
    core = cv2.erode(m, np.ones((3, 3), np.uint8)); core = core if core.sum() > .3*m.sum() else m; _, lb = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(core > 0); lut = np.zeros((lb.max()+1, 3), np.uint8); lut[lb[ys, xs]] = a[ys, xs]
    return np.dstack([np.where(core[..., None] > 0, a, lut[lb]), enc(cv2.GaussianBlur(m.astype(np.float32), (0, 0), soft_))])
def label(w=760, h=430):                                                # a zinc plant label, lettered by hand
    r = np.random.default_rng(4); n = cv2.GaussianBlur(r.normal(size=(h, w)).astype(np.float32), (0, 0), sigmaX=22, sigmaY=1.6)*60+cv2.GaussianBlur(r.normal(size=(h, w)).astype(np.float32), (0, 0), 14)*70; base = np.array([176, 188, 190], np.float32)+n[..., None]*np.array([.9, 1., 1.]); im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)[..., ::-1]); d = ImageDraw.Draw(im); F = "/usr/share/fonts/truetype/liberation/LiberationSerif-"; ink = (34, 40, 36)
    def line(t, y, s, st="Regular", c=ink): f = ImageFont.truetype(F+st+".ttf", s); d.text(((w-d.textlength(t, font=f))/2, y), t, font=f, fill=c)
    d.rounded_rectangle([14, 14, w-15, h-15], 16, outline=ink, width=3); line("JARDIN DES PLANTES", 38, 45, "Bold"); line("Grande serre", 92, 34, "Italic"); d.line([w*.38, 146, w*.62, 146], fill=ink, width=2); line("FICUS ELASTICA Roxb.", 160, 38); line("“When I go into the glass houses and I see the", 228, 29, "Italic"); line("strange plants of exotic lands, it seems to me", 264, 29, "Italic"); line("that I enter into a dream.”", 300, 29, "Italic"); line("H. ROUSSEAU, 1910", 350, 25)
    a = np.array(im)[..., ::-1].astype(np.float32); blur = cv2.GaussianBlur(a, (0, 0), .9); a = blur*(1+.05*cv2.GaussianBlur(r.normal(size=(h, w, 1)).astype(np.float32), (0, 0), 1.2)[..., None]*3); m = np.zeros((h, w), np.uint8); cv2.rectangle(m, (18, 4), (w-19, h-5), 255, -1); cv2.rectangle(m, (4, 18), (w-5, h-19), 255, -1)
    for q in ((18, 18), (w-19, 18), (18, h-19), (w-19, h-19)): cv2.circle(m, q, 14, 255, -1)
    for q in ((36, 36), (w-37, 36)): cv2.circle(a, q, 6, (50, 56, 56), -1)
    return np.dstack([np.clip(a, 0, 255).astype(np.uint8), m])
def make(p=None, out=None):
    img = cv2.imread(f"{HERE}/source/myself.jpg"); k = img.shape[1]/1300
    dark = lambda t: (lambda a, l: (l[..., 0] < t))
    houses = lambda a, l: (lambda y, x: (l[..., 0] < 56) | (y > np.where(x < 141, 952, 1013)))(*(np.mgrid[:a.shape[0], :a.shape[1]]/2.2+np.array([884, 0])[:, None, None]))
    trim = lambda m, a: (cv2.fillPoly(m, [np.round((np.array(GAP, float)-[462, 474])*1.15).astype(np.int32)], 0), hand(m))[1]
    P = dict(me=cutout(img, k, (462, 474, 896, 1596), ME, scale=1.15, extra=lambda m, a: cv2.erode(trim(m, a), np.ones((3, 3), np.uint8)), grow=7), houses=cutout(img, k, (0, 884, 200, 1150), sky=houses, scale=2.2), balloon=cutout(img, k, (994, 500, 1056, 590), [(1001,540),(1003,520),(1015,509),(1030,508),(1043,517),(1050,535),(1047,552),(1038,568),(1037,582),(1020,582),(1017,570),(1006,555)], scale=2.2, grow=5), couple=cutout(img, k, (160, 1421, 238, 1514), sky=lambda a, l: (l[..., 0] < 30) & (l[..., 1] < 9), scale=2.6, extra=lambda m, a: cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), least=.03),
      lamp=cutout(img, k, (938, 1150, 968, 1199), sky=lambda a, l: l[..., 0] < 40, scale=2.9), tree=cutout(img, k, (1108, 955, 1246, 1204), sky=lambda a, l: (l[..., 0] < 52) | ((l[..., 2] > 17) & (l[..., 1] < 1) & (l[..., 0] < 78)), scale=2.2), poplar=cutout(img, k, (782, 1070, 936, 1190), sky=lambda a, l: (l[..., 2] > 12) & (l[..., 0] < 74) & (np.mgrid[:a.shape[0], :a.shape[1]][0]/2.2+1070 > np.interp(np.mgrid[:a.shape[0], :a.shape[1]][1]/2.2+782, [782, 800, 900, 936], [1068, 1074, 1135, 1186])) & (l[..., 1] < 0) & (np.mgrid[:a.shape[0], :a.shape[1]][1] > 14), scale=2.2),
      cloud=cutout(img, k, (918, 604, 1290, 745), sky=lambda a, l: (l[..., 1] > -1.5) & (l[..., 0] > 58), scale=1.2, soft_=2.), cloud2=cutout(img, k, (730, 346, 1012, 432), sky=lambda a, l: (l[..., 0] > 69) & (l[..., 1] > -9), scale=1.2, soft_=2.), sand=np.dstack([cv2.resize(img[int(1440*k):int(1530*k), int(880*k):int(1080*k)], (420, 190), interpolation=cv2.INTER_AREA), np.full((190, 420), 255, np.uint8)]), label=label())
    cells = [dict(img=v[::-1], name=n) for n, v in P.items()]; sheet, pos = pack(cells, 2048)
    if out: a = sheet[..., 3:]/255.; cv2.imwrite(out, (np.array([150, 60, 160])*(1-a)+sheet[..., :3]*a).astype(np.uint8))
    if p: Image.fromarray(cv2.cvtColor(sheet, cv2.COLOR_BGRA2RGBA)).save(f"{p.web}/paris.webp", quality=88, method=5, exact=True)
    return dict(paris=dict(size=[sheet.shape[1], sheet.shape[0]], cells={c["name"]: pos[i] for i, c in enumerate(cells)}))
if __name__ == "__main__": print(make(None, f"{HERE}/build/paris.png"))
