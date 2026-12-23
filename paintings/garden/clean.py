"""The scan is a photograph of a printed page: take the halftone dots out, cool the ink a little, and give the paint its bristle marks back."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
SRC = f"{ROOT}/paintings/garden/source"

def descreen(im):
    """The three ink screens sit at 310/1024 cycles a pixel, their rosettes at 160/1024: notch the rosettes out, let nothing past the screens."""
    h, w = im.shape[:2]; pad = 64; a = cv2.copyMakeBorder(im, pad, pad, pad, pad, cv2.BORDER_REFLECT).astype(np.float32); H, W = a.shape[:2]
    fy, fx = np.meshgrid(np.fft.fftfreq(H)*1024, np.fft.rfftfreq(W)*1024, indexing="ij"); r = np.hypot(fx, fy); keep = 1-smooth(205, 285, r)
    for dx, dy in ((0, 160), (160, 0), (212, 80), (80, 212), (80, 299), (300, 80), (220, 219)):
        for sx in (1, -1):
            for sy in (1, -1): keep = keep*(1-np.exp(-((fx-sx*dx)**2+(fy-sy*dy)**2)/(2*7.**2)))
    out = np.dstack([np.fft.irfft2(np.fft.rfft2(a[..., c])*keep, s=(H, W)) for c in range(3)])[pad:-pad, pad:-pad]; return out

@njit(cache=True)
def _lic(noise, th, n):
    H, W = th.shape; out = np.zeros((H, W), np.float32)
    for y in range(H):
        for x in range(W):
            s = noise[y, x]; m = 1.
            for d in (1., -1.):
                px, py, a = float(x), float(y), th[y, x]; c, q = np.cos(a)*d, np.sin(a)*d
                for _ in range(n):
                    px += c; py += q; ix, iy = int(px+.5), int(py+.5)
                    if ix < 0 or iy < 0 or ix >= W or iy >= H: break
                    a = th[iy, ix]; c2, q2 = np.cos(a), np.sin(a)
                    if c2*c+q2*q < 0: c2, q2 = -c2, -q2
                    c, q = c2, q2; s += noise[iy, ix]; m += 1.
            out[y, x] = s/m
    return out

def bristle(im, amount=.042, n=16):
    """Fine ridges along each stroke, where the print has lost them. Finer than anything the print could show, so nothing he painted is changed."""
    g = cv2.GaussianBlur(cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.6); a, b = cv2.Scharr(g, cv2.CV_32F, 1, 0), cv2.Scharr(g, cv2.CV_32F, 0, 1)
    A, D, O = [cv2.GaussianBlur(q, (0, 0), 9) for q in (a*a, b*b, a*b)]; th = (.5*np.arctan2(2*O, A-D)+np.pi/2).astype(np.float32); rng = np.random.default_rng(3); k = rng.normal(size=g.shape).astype(np.float32); k = cv2.GaussianBlur(k, (0, 0), .8)
    l = _lic(k, th, n); l -= cv2.GaussianBlur(l, (0, 0), 3.5); l /= l.std(); co = np.sqrt((A-D)**2+4*O*O)/(A+D+1e-6); return im*(1+amount*np.clip(l, -2.4, 2.4)*(.45+.55*co))[..., None]

def temper(im):
    """The print runs hot. Pull the yellows and greens back towards paint, and leave the blues, lilacs and pinks nearly alone."""
    l = lab_of(np.clip(im, 0, 255)); C = np.hypot(l[..., 1], l[..., 2]); hot = smooth(10, 70, l[..., 2]); k = 1-.07*hot*smooth(20, 75, C)-.02; l[..., 1] *= k; l[..., 2] *= k; l[..., 1] += 1.2*hot
    return np.clip(cv2.cvtColor(l.astype(np.float32), cv2.COLOR_LAB2BGR)*255, 0, 255)

def clean():
    f = f"{ROOT}/paintings/garden/build/clean.png"; os.makedirs(os.path.dirname(f), exist_ok=True)
    if not os.path.exists(f):
        im = cv2.imread(f"{SRC}/basel.jpg"); a = descreen(im); b = np.dstack([cv2.GaussianBlur(a[..., c], (0, 0), 2.6) for c in range(3)]); a = a+.75*np.clip(a-b, -40, 40); a = temper(a); cv2.imwrite(f, np.clip(bristle(a), 0, 255).astype(np.uint8))
    return f
if __name__ == "__main__":
    f = clean(); a, b = cv2.imread(f"{SRC}/basel.jpg"), cv2.imread(f); print(a.shape)
    for i, (x, y) in enumerate(((1150, 1700), (2300, 200), (200, 900))): cv2.imwrite(f"{ROOT}/paintings/garden/build/clean{i}.png", np.hstack([a[y:y+430, x:x+700], b[y:y+430, x:x+700]]))
    cv2.imwrite(f"{ROOT}/paintings/garden/build/clean_all.png", cv2.resize(np.vstack([a, b]), None, fx=.4, fy=.4, interpolation=cv2.INTER_AREA))
