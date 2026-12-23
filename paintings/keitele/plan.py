"""What is where in Lake Keitele: the crop, the horizon, and a label for every part. Used by build.py."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
SKY, HILL, RIDGE, ISLE, STILL, BAND, FLECK = 1, 6, 7, 8, 9, 10, 11
# Edges of the ribbons of ruffled water, as rows y over columns x. Each: (upper edge, lower edge).
RIBBONS = dict(
  b1=([(0,178),(560,176),(800,177),(890,186)], [(0,216),(200,209),(290,205),(400,205),(600,205),(800,203),(890,201)]),
  b2=([(0,238),(250,238),(560,241),(700,239),(890,240)], [(0,250),(300,252),(800,255),(890,251)]),
  b3=([(0,285),(100,281),(250,277),(560,280),(800,281),(1600,281)], [(0,310),(300,308),(560,312),(1000,312),(1200,324),(1500,332),(1600,336)]),
  b4=([(0,450),(200,453),(400,470),(600,483),(740,490),(890,505),(1100,520),(1300,533),(1480,543),(1600,547)], [(0,478),(200,490),(400,503),(600,520),(740,528),(850,545),(940,549),(1100,551),(1250,560),(1350,579),(1600,579)]),
  b5=([(0,594),(300,592),(560,590),(740,588),(900,580),(1100,583),(1250,585),(1350,579),(1600,579)], [(0,662),(230,660),(400,655),(560,652),(740,648),(940,645),(1100,640),(1200,628),(1480,620),(1600,614)]),
  b6=([(0,735),(130,722),(230,715),(340,712),(420,702),(540,700),(720,692),(860,690),(940,686),(1080,684),(1200,672),(1480,660),(1600,655)], [(0,778),(190,782),(340,778),(420,778),(560,772),(700,768),(800,764),(960,764),(1000,771),(1600,771)]),
  b7=([(0,830),(100,830),(210,826),(340,822),(440,816),(600,804),(720,794),(830,790),(960,779),(1000,771),(1600,771)], [(0,928),(100,925),(200,920),(320,912),(460,905),(560,898),(640,890),(700,885),(800,880),(960,868),(1060,858),(1180,848),(1300,835),(1430,828),(1500,815),(1600,810)]))
SHORE = [(0,157),(200,157),(400,155),(600,154),(800,154),(1000,154),(1500,155),(1600,155)]
def label():
    p = Painting("keitele", "keitele.jpg", crop=(.006, .002, .995, .986), hor=128, hw=1.05, eye=5.2)
    lab = lab_of(cv2.GaussianBlur(p.small, (0, 0), 2.2)); L, b = lab[..., 0], lab[..., 2]; X, Y = np.meshgrid(np.arange(p.W), np.arange(p.H)); at = lambda pts: np.interp(np.arange(p.W), *zip(*pts))
    p.cls[:] = STILL; top = Y < at(SHORE); p.cls[top] = HILL
    sky = (Y < 104) & (cv2.medianBlur(((L > 49) | (b > 6)).astype(np.uint8)*255, 7) > 128); n, lb = cv2.connectedComponents(sky.astype(np.uint8)); keep = np.unique(lb[0][sky[0]]); sky = np.isin(lb, keep[keep > 0])
    p.cls[sky & top] = SKY
    near = (p.cls == HILL) & (Y > at([(0,20),(130,50),(200,64),(270,96),(330,112),(430,121),(540,122),(580,113),(640,106),(700,112),(800,118),(900,117),(1400,116),(1430,84),(1500,76),(1600,76)])); p.cls[near] = RIDGE
    isle = np.zeros_like(p.cls); poly = [(893,222),(889,200),(884,190),(896,166),(910,154),(902,130),(930,108),(1000,100),(1080,92),(1100,87),(1230,88),(1262,82),(1300,78),(1345,77),(1372,86),(1420,90),(1476,90),(1496,118),(1510,150),(1500,166),(1508,196),(1518,214),(1514,236),(1494,226),(1450,224),(1300,222),(1100,221),(1000,220)]
    cv2.fillPoly(isle, [np.array(poly, np.int32)], 1); rim = cv2.morphologyEx(isle, cv2.MORPH_GRADIENT, np.ones((13, 13), np.uint8)) > 0; warm = (b > -9) & (L < 62)
    m = np.where(rim & (Y < 152), warm & (cv2.dilate(isle, np.ones((9, 9), np.uint8)) > 0), isle > 0); m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(m); m = lb == 1+np.argmax(st[1:, 4]); p.cls[m] = ISLE
    for k, (up, lo) in RIBBONS.items(): inside = (Y >= at(up)) & (Y < at(lo)) & (p.cls == STILL) & (X < (900 if k in ("b1", "b2") else 1e4)); p.cls[inside] = BAND
    p.cls[(Y >= at(RIBBONS["b7"][1])) & (p.cls == STILL)] = FLECK
    return p, X, Y
if __name__ == "__main__": p, X, Y = label(); p.show_labels()
