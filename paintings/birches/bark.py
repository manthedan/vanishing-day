"""The bark of each kind of trunk, unrolled: his own paint in front, and round the back more of the same paint from the same height. Columns side by side in one picture, bark.webp."""
from build import *
from quilt import quilt
from PIL import Image
S, K = p.big, p.K; HH, TOP = 2048, 2.3; cls = cv2.resize(p.cls, (S.shape[1], S.shape[0]), interpolation=cv2.INTER_NEAREST); h = TOP*(1-(np.arange(HH)+.5)/HH)
def unroll(n, w, wide=62):
    """The front of a trunk, straightened: columns are the angle round it, rows the height."""
    t = TR[n]; th = ((np.arange(w)+.5)/w-.5)*2*np.pi; c, r = np.interp(h, t["h"], t["c"]), np.interp(h, t["h"], t["rad"]); X = t["x"]+c[:, None]+r[:, None]*np.sin(th)[None]; Z = t["z"]-r[:, None]*np.cos(th)[None]*0; u = (X/Z*F+800)*K; v = np.repeat(((256-(h-EYE)*F/t["z"])*K)[:, None], w, 1)
    im = cv2.remap(S, u.astype(np.float32), v.astype(np.float32), cv2.INTER_AREA if 0 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); lb = cv2.remap(cls, u.astype(np.float32), v.astype(np.float32), cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT, borderValue=0); lab_ = {**big, **thin}[n]
    rg = np.random.default_rng(w+len(n)*7+ord(n[-1])); rag = [np.clip(sum(cv2.resize(rg.normal(size=(c, 1)).astype(np.float32), (1, HH), interpolation=i)[:, 0]*s for c, i, s in ((14, cv2.INTER_CUBIC, 11), (70, cv2.INTER_NEAREST, 6), (300, cv2.INTER_LINEAR, 3))), -24, 14) for _ in 'lr']      # his part ends in a ragged edge, not a ruled line
    ok = (lb == lab_) & (np.degrees(th)[None] < wide+rag[0][:, None]) & (np.degrees(th)[None] > -wide-rag[1][:, None]); ok &= (h < (1.9 if n in BIG else 9))[:, None]; ok = cv2.erode(ok.astype(np.uint8), np.ones((3, 5), np.uint8)); return im, ok
ROW = lambda q: (1-q/TOP)*HH
def fill(n, w, srcs, seed, own=True, block=(104, 84), over=30, spread=130, high=lambda q: min(q, 1.72)):
    im, ok = unroll(n, w) if own else (np.zeros((HH, w, 3), np.uint8), np.zeros((HH, w), np.uint8)); ps = [unroll(q, w, 74) for q in srcs]; src, val = np.hstack([a for a, _ in ps]), np.hstack([b for _, b in ps])
    return quilt(src, val, (HH, w), block, over, tries=260, seed=seed, start=im, known=ok, wrap=(True, False), rows=lambda y: ROW(high((1-y/HH)*TOP)), spread=spread)
BIGS = ["T1", "T2", "T3"]
cols = [("T1", fill("T1", 512, BIGS, 1)), ("T2", fill("T2", 512, BIGS, 2)), ("T3", fill("T3", 512, ["T3", "T2", "T1"], 3)), ("W1", fill("T2", 512, BIGS, 14, own=False, high=lambda q: min(1.5*q+.12, 1.72))), ("W2", fill("T3", 512, ["T6", "T3", "T4"], 25, own=False, high=lambda q: min(1.25*q, 1.72))),
        ("T6", fill("T6", 256, ["T6", "T4", "T8"], 6, block=(90, 60), over=22)), ("T7", fill("T7", 256, ["T7", "T8", "T6"], 7, block=(90, 60), over=22)), ("T8", fill("T8", 256, ["T8", "T6", "T7"], 8, block=(90, 60), over=22))]
for i, n in enumerate(["S1", "S2", "S3", "S17", "S19", "S11"]): cols.append((n, fill(n, 128, ["S1", "S2", "S3"], 30+i, block=(64, 34), over=12, spread=260)))
at, out, U = 0, [], {}
def close(im):
    """Let the right edge run over into the left one, so that no line shows where the bark meets itself at the back."""
    n = im.shape[1]//22; a = np.linspace(0, 1, n)[None, :, None]**1.5; im = im.astype(np.float32); im[:, -n:] = im[:, -n:]*(1-a)+im[:, :n][:, ::-1]*a; return im.clip(0, 255).astype(np.uint8)
for n, im in cols: im = close(im); U[n] = [at, im.shape[1]]; at += im.shape[1]; out.append(im)
print("bark", at, HH); sheet = np.hstack(out); sheet = np.pad(sheet, ((0, 0), (0, 4096-at), (0, 0)), mode="wrap") if at < 4096 else sheet; cv2.imwrite(f"{p.build}/sheets/bark.png", sheet); json.dump(U, open(f"{p.build}/bark.json", "w")); p.save("bark_small.png", cv2.resize(sheet, None, fx=.4, fy=.4, interpolation=cv2.INTER_AREA))
