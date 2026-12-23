"""The lie of the land, the same in python and in world.js: lawn at 0, a bank down to the river on the left, the other bank with the bathers, and how far away everybody stands."""
import numpy as np
EYE, F, HOR, WATER_Y = 1.6, 1600*3.2/(2*1.38), 212., -1.25
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
E2, YAW2, F2, HOR2 = (-20.5, .35, -8.), np.radians(-40.), 2200., 381.                            # where Seurat's Bathers lines up: the eye, which way it looks, and its lens
def shore(z): z = np.asarray(z, float); return -4.95-2.9*(ss(14, 29, z)-ss(33, 52, z))+.075*np.maximum(z-48, 0)+.9*np.maximum(z-230, 0)+.6*ss(0, -12, z)*np.sin(z*.21)
def local2(x, z): dx, dz = np.asarray(x, float)-E2[0], np.asarray(z, float)-E2[2]; c, s = np.cos(YAW2), np.sin(YAW2); return dx*c-dz*s, dx*s+dz*c
def world2(x, z): c, s = np.cos(YAW2), np.sin(YAW2); return E2[0]+np.asarray(x)*c+np.asarray(z)*s, E2[2]-np.asarray(x)*s+np.asarray(z)*c
def shore2(z): z = np.asarray(z, float); return np.minimum(1.4+.84*np.minimum(z, 0), np.maximum(.86, .31*z-.2))-1.4*ss(7.5, 11.5, z)-.165*np.maximum(z-10.5, 0)      # in the bathers' own frame
def land(x, z):
    s = np.asarray(x, float)-shore(z); a = -1.05*(1-ss(.2, 3.4, s))-.8*(1-ss(-.4, .2, s)); u, v = local2(x, z); t = shore2(v)-u; b = -.45-.8*(1-ss(-.35, .25, t))-.6*(1-ss(-2, -.3, t))+.45*ss(3, 14, t); return np.maximum(a, b)
def ground_depth(x, y, surface=land, far=160., near=3.3):
    x, y = np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(y, float)); dx, dy = (x-800)/F, (HOR-y)/F; z = np.full(len(x), far); hit = np.zeros(len(x), bool); q = near
    while q < far: new = ~hit & (EYE+dy*q <= surface(dx*q, np.full(len(x), q))); z[new] = q; hit |= new; q *= 1.004
    return z
def stands(f, name=None):
    """Depth of a lifted thing, from the row its foot stands on."""
    xs = [q[0] for poly in f["polys"] for q in poly] or [q[0] for l, _ in f["line"] for q in l]; x = f.get("at", (min(xs)+max(xs))/2)
    if "water" in f: return (EYE-WATER_Y)*F/(f["water"]-HOR)
    if "foot" in f: return float(ground_depth(x, f["foot"])[0])+f.get("back", 0)
