"""The sky all round Lake Keitele: banks of cream cloud on blue, lying in rows under a flat ceiling as in the painter's strip of sky. Straight above the picture the clouds are thick where the water below shows them white, so the lake mirrors what he painted."""
from plan import *
CREAM, WHITE, BLUE, DEEP, LILAC = [np.array(c[::-1], float) for c in ((244,237,206), (238,238,228), (143,161,204), (112,134,186), (178,182,200))]
def white_in_water(p):
    """How white the painted still water is, per column: near rows (low sky) and far down (higher sky)."""
    K = p.cls; Y = np.mgrid[0:p.H, 0:p.W][0]; L = lab_of(p.small)[..., 0]; out = []
    for a, b in ((308, 600), (600, 1000)):
        ok = ((K == STILL) | (K == FLECK)) & (Y >= a) & (Y < b); v = (L*ok).sum(0)/np.maximum(ok.sum(0), 1); out.append(cv2.GaussianBlur(v.reshape(1, -1).astype(np.float32), (0, 0), 40)[0])
    return [np.clip((v-68)/9, -1.3, 1.3) for v in out]
def build(p):
    AZ, EL = p.sky_dirs(); eld = np.degrees(EL); s = np.sin(np.maximum(EL, .004)); lift = s+.10; x, z = np.cos(EL)*np.sin(AZ)/lift, np.cos(EL)*np.cos(AZ)/lift; t = .35; x, z = x*np.cos(t)+z*np.sin(t), z*np.cos(t)-x*np.sin(t)     # a flat ceiling of cloud, its rows a little aslant
    P = lambda fx, fz: np.stack([x*fx, z*fz, np.zeros_like(x)], -1); n = lambda q, k: (lambda v: v/v.std())(p.noise3(q, 1., k)); w = np.stack([n(P(1.3, 1.3), 50+i) for i in range(3)], -1)*[.22, .12, 0]
    big, mid, fine = n(P(1.25, 3.1)+w, 7), n(P(3.2, 7.4)+w*2, 17), n(P(8., 17.)+w*3, 27); f = big+.70*mid+.34*fine*smooth(5, 16, eld); f /= f.std()
    u = 800+np.tan(np.clip(AZ, -1.2, 1.2))*p.F; near, far = [np.interp(u, np.arange(1600), v) for v in white_in_water(p)]; t = smooth(4.5, 7.5, eld); show = near*(1-t)+far*t; inside = smooth(-1300, 0, u)*smooth(2900, 1600, u)*smooth(17, 10, eld)*(np.abs(AZ) < 1)
    f = f*(1-.25*inside)+1.*show*inside+np.interp(eld, [0, 6, 20, 45, 90], [.2, .15, .05, -.25, -.5]); edge = np.interp(eld, [0, 8, 90], [.30, .16, .10]); cloud = smooth(-edge, edge, f)
    under = smooth(.0, .8, f)-smooth(.8, 1.9, f)*.5; k = smooth(8, 60, eld)[..., None]; blue = (BLUE*(1-k)+DEEP*k)*(1+.05*np.clip(mid, -2, 2))[..., None]; k = smooth(5, 34, eld)[..., None]; c = (CREAM*(1-k)+WHITE*k); sh = (np.clip(.34-.30*under+.10*np.clip(-mid, -1, 2), 0, .5)*smooth(1, 7, eld))[..., None]; c = c*(1-sh)+LILAC*sh; m = cloud[..., None]; c = blue*(1-m)+c*m
    e = gaussian_filter(np.hstack([f]*3), 2.4); gy, gx = np.gradient(e); gx /= np.maximum(np.cos(np.hstack([EL]*3)), .25); a = (np.arctan2(-gy, gx)+np.pi/2)[:, p.PW:2*p.PW]; m = np.exp(-np.abs(f)*1.3)*.8; return c, np.clip(np.angle(np.exp(2j*a)*m+(1-m))/2, -.42, .42)                       # strokes go round the edge of a cloud and level elsewhere
if __name__ == "__main__":
    p, X, Y = label(); c, th = build(p); c = np.clip(c, 0, 255).astype(np.uint8); p.save("sky_try.png", np.vstack([cv2.resize(c, None, fx=1.9, fy=1.9), cv2.resize(c[200:246, 440:584], (1946, 621), interpolation=cv2.INTER_CUBIC)]))
