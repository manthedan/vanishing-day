"""Put the sheets together for the web. Each tile carries a margin of its own wrapped-round edge, so that filtering never shows the join."""
from paint import *
from PIL import Image
D, W, M = f"{ROOT}/paintings/birches/build", f"{ROOT}/web/worlds/birches", 16
R = lambda n: cv2.imread(f"{D}/sheets/{n}.png")
def tile(im, x=False): return np.pad(im, ((M, M), (M, M) if x else (0, 0), (0, 0)), mode="wrap")
def out(n, im, q): Image.fromarray(im[..., ::-1]).save(f"{W}/{n}.webp", quality=q, method=6); print(n, im.shape, f"{os.path.getsize(f'{W}/{n}.webp')/1e6:.2f} MB", flush=True)
out("floor", np.vstack([tile(R("carpet")), tile(R("meadow"))]), 74)
out("gold", np.vstack([tile(R("dust")), tile(R("robe")), np.hstack([R("ochre"), R("stem")])]), 72)
wall = np.pad(R("wall"), ((M, M), (0, 0), (0, 0)), mode="edge"); half = lambda n: tile(cv2.resize(R(n), (992, 992), interpolation=cv2.INTER_AREA), True)
out("wood", np.vstack([wall, np.hstack([half("boughs"), half("leaves")])]), 70)
out("bark", R("bark"), 55)
for f, a in (("painting.jpg", 2560),):
    im = cv2.imread(f"{D}/painting_full.png"); im = cv2.resize(im, (a, round(im.shape[0]*a/im.shape[1])), interpolation=cv2.INTER_AREA); cv2.imwrite(f"{W}/{f}", im, [cv2.IMWRITE_JPEG_QUALITY, 74, cv2.IMWRITE_JPEG_PROGRESSIVE, 1]); print(f, f"{os.path.getsize(f'{W}/{f}')/1e6:.2f} MB")
print(f"{sum(os.path.getsize(f'{W}/{f}') for f in os.listdir(W))/1e6:.2f} MB in all", sorted(os.listdir(W)))
