"""One field for four paintings: where the two stacks stand, and where Monet stood for each canvas.
Read off each picture (1600 px wide): centre, foot, eaves, tip and half width of both stacks. Solve for eye level, field of view and place so that the stacks are as nearly as possible the same pair each time.
What cannot be the same (Monet painted several pairs of stacks, over two winters) is kept per season, and the stacks quietly change by that much as you walk."""
import json, os, numpy as np
from scipy.optimize import least_squares
HERE = os.path.dirname(os.path.abspath(__file__)); EYE = 2.2
#            H     A: cx, foot, eaves, tip, half         B: the same                       eye level, F (guesses)
SEEN = dict(
  summer=(963,  (1020, 818, 612, 262, 322), (283, 738, 625, 420, 163), 552, 1219),
  frost=(1113,  (408, 922, 735, 322, 333), (1193, 905, 752, 500, 172), 648, 1290),
  gold=(1126,   (465, 717, 600, 388, 177), (785, 872, 612, 240, 343), 522, 1290),
  violet=(1128, (990, 716, 600, 390, 163), (592, 858, 660, 292, 286), 545, 1290))
NAMES = list(SEEN)
def place(n, q):
    H, A, B, h0, F0 = SEEN[n]; h, F, s, ea, eb = h0+q[0]*20, F0*(1+q[1]*.05), 1+q[2]*.05, q[3], q[4]; out = []
    if n == "summer": F, s = 1219., 1.
    for (cx, foot, eave, tip, half), e in ((A, ea), (B, eb)):
        z = EYE*s*F/(foot-h)*(1+.1*e); zc = z/(1-.8*half/F) ; m = zc/F; out.append(dict(x=(cx-800)*m, z=zc, R=half*m, top=EYE*s+(h-tip)*m, eave=EYE*s+(h-eave)*m, foot=EYE*s-(foot-h)*z/F))
    return dict(H=H, hor=h, F=F, eye=EYE*s, A=out[0], B=out[1])
def err(q):
    q = q.reshape(4, 5); P = [place(n, a) for n, a in zip(NAMES, q)]; e = [(q*[.8, .4, .4, .7, .7]).ravel()]
    for k in "AB":
        for f, w in (("R", 3.), ("top", 2.)): v = np.log([p[k][f] for p in P]); e.append(w*(v-v.mean())*3)
    d = np.log([np.hypot(p["A"]["x"]-p["B"]["x"], p["A"]["z"]-p["B"]["z"]) for p in P]); e.append(6*(d-d.mean())); return np.concatenate(e)
def solve():
    q = least_squares(err, np.zeros(20)).x.reshape(4, 5); P = {n: place(n, a) for n, a in zip(NAMES, q)}
    s = P["summer"]; a0, b0 = np.array([s["A"]["x"], s["A"]["z"]]), np.array([s["B"]["x"], s["B"]["z"]]); C = (a0+b0)/2; ax = np.arctan2(b0[0]-a0[0], b0[1]-a0[1])
    for n, p in P.items():                                    # turn and shift each painter's own view so that the pair lies on the same line, about the same middle
        a, b = np.array([p["A"]["x"], p["A"]["z"]]), np.array([p["B"]["x"], p["B"]["z"]]); m = (a+b)/2; yaw = ax-np.arctan2(b[0]-a[0], b[1]-a[1]); yaw = (yaw+np.pi) % (2*np.pi)-np.pi; c, t = np.cos(yaw), np.sin(yaw)
        w = lambda v: np.array([v[0]*c+v[1]*t, -v[0]*t+v[1]*c]); E = C-w(m); p["site"] = dict(x=E[0], z=E[1], yaw=yaw)
        for k, v in (("A", a), ("B", b)): p[k]["wx"], p[k]["wz"] = w(v)+E
        p["phi"] = float(np.arctan2(E[0]-C[0], E[1]-C[1])); p["d"] = float(np.hypot(*(a-b)))
    return P, C, ax
if __name__ == "__main__":
    P, C, ax = solve(); print("middle", C.round(2), "axis", round(np.degrees(ax)))
    for n, p in P.items():
        print(n, "hor %.0f F %.0f eye %.2f d %.2f" % (p["hor"], p["F"], p["eye"], p["d"]), "site", {k: round(float(v), 2) for k, v in p["site"].items()}, "phi", round(np.degrees(p["phi"])), "dist", round(np.hypot(p["site"]["x"]-C[0], p["site"]["z"]-C[1]), 1))
        for k in "AB": print("   ", k, {f: round(float(v), 2) for f, v in p[k].items()})
