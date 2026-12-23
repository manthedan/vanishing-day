"""Skies all the way round, from a painting's own colours: used by build.py (the storm) and build_sunset.py (the evening)."""
import numpy as np, cv2
from paint import smooth
from scipy.ndimage import map_coordinates
class Pan:
    """Noise on the sphere, drawn out along the brush. seed: which sky. slant(az, el): the direction of the brush, radians anticlockwise from level."""
    def __init__(s, p, seed, slant, smear=9.): s.p, s.seed, s.slant, s.smear, s.k = p, seed, slant, smear, 0
    def field(s, az, el, f, octaves=((1, .62), (2.2, .45), (4.7, .34), (9.5, .24)), stretch=1.):
        d = np.stack([np.cos(el)*np.sin(az), np.sin(el), np.cos(el)*np.cos(az)], -1); w = np.stack([s.p.noise3(d, 3., i, s.seed) for i in range(3)], -1); q = d+.13*w; s.k += 7; v = sum(a*s.p.noise3(q, f*m, s.k+i, s.seed+20) for i, (m, a) in enumerate(octaves)); th = s.slant(az, el)*np.ones_like(az); H, W = v.shape; jj, ii = np.mgrid[0:H, 0:W].astype(float); out = 0
        for t in np.linspace(-1, 1, 21): r = t*np.radians(s.smear)*stretch; dx = r*np.cos(th)/np.maximum(np.cos(el), .2)/(2*np.pi)*W; dy = -r*np.sin(th)/(np.radians(96))*H; o = map_coordinates(np.hstack([v, v[:, :2]]), [np.clip(jj+dy, 0, H-1), (ii+dx) % W], order=1); out = out+o*(1-.6*t*t)
        return (out-out.mean())/out.std()
def lerp(a, b, t): return a*(1-t[..., None])+np.array(b, float)*t[..., None]
