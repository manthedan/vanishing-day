"""Numbers for the page, packed: x.bin -> x.bin.json. And pictures that must stay exactly as they are: x.png -> x.webp, without loss, half as big.

  python3 tools/pack_bins.py                       pack every web/worlds/*/*.bin and *.png and remove the raw file. Run it after any build script that writes one
  python3 tools/pack_bins.py show WORLD/x.bin      print the first rows of a packed one again: bytes, or strokes for a canvas
  python3 tools/pack_bins.py alpha [WORLD/x.webp]  pack the transparency of one picture, or of all, as tightly as it goes. Colours and pixels stay as they are. Takes minutes; run it last

A hosted page doesn't give raw .bin files to visitors on a public link, so they travel as text. How: the bytes are put down column by column (first the first byte of every
row, then every second byte, ...), because neighbours in a column are alike and pack to half of what rows do; the length of a row goes before them, as one byte; all of it is
deflated (zlib) and written as base64 in quotes. `numbers` in web/engine/gl.js undoes it, and gives the same bytes that were in x.bin."""
import base64, glob, hashlib, json, os, sys, zlib
import numpy as np
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "worlds")
ROW = dict(walls=10, bricks=8, relief=1, bathers=14, forms=20, frost=14, gold=14, violet=14, mount=36, view2=16, reeds=2, canvas=16, study=16, bridge=16)      # how many bytes one row has, as the build script writes it

def pack(raw, row):
    a = np.frombuffer(raw, np.uint8); assert len(a) % row == 0, f"{len(a)} bytes are not rows of {row}"
    return '"' + base64.b64encode(zlib.compress(bytes([row]) + a.reshape(-1, row).T.tobytes(), 9)).decode() + '"'
def unpack(text): b = zlib.decompress(base64.b64decode(json.loads(text))); return np.frombuffer(b, np.uint8, offset=1).reshape(b[0], -1).T.tobytes()
def write(path, raw, row=None):
    """path: .../x.bin, written as x.bin.json"""
    t = pack(raw, row or ROW[os.path.basename(path)[:-4]]); assert unpack(t) == bytes(raw); open(path + ".json", "w").write(t); print(os.path.relpath(path, WEB), len(raw), "->", len(t), hashlib.sha256(raw).hexdigest())

# The strokes of a painting: x, y (tenths of a picture point), angle (thousandths), length, width (tenths), kind, layer, depth (centimetres). `strokes` in gl.js reads them.
STROKE = np.dtype([("x", "<u2"), ("y", "<u2"), ("a", "<u2"), ("l", "<u2"), ("w", "<u2"), ("kind", "u1"), ("layer", "u1"), ("z", "<u4")]); ORDER = ("x", "y", "a", "l", "w", "z", "kind", "layer")
def write_strokes(path, rows):
    """rows: [[x, y, a, l, w, z, kind, layer], ...] in whole numbers. They are laid in the order of their layers, and within one in the order they come in."""
    q = np.array(rows, np.int64).reshape(-1, 8); q = q[np.argsort(q[:, 7], kind="stable")]; s = np.zeros(len(q), STROKE)
    for i, k in enumerate(ORDER): s[k] = q[:, i]; assert (s[k] == q[:, i]).all(), f"{k} doesn't fit: {q[:, i].min()} to {q[:, i].max()}"
    write(path, s.tobytes(), 16)
def read_strokes(path): s = np.frombuffer(unpack(open(path + ".json").read()), STROKE); return np.stack([s[k].astype(np.int64) for k in ORDER], 1)

def picture(path):
    from PIL import Image
    a = Image.open(path); a = a.convert("RGBA" if "A" in a.getbands() else "RGB"); f = path[:-4] + ".webp"; a.save(f, lossless=True, quality=100, method=6, exact=True); b = Image.open(f)
    assert (b.mode, b.size, b.tobytes()) == (a.mode, a.size, a.tobytes()); print(os.path.relpath(f, WEB), os.path.getsize(path), "->", os.path.getsize(f))

def alpha(path):
    """In a .webp with soft edges the transparency lies in a piece of its own (ALPH), packed without loss, but usually in haste. It is packed again; every other byte is copied."""
    import io, struct
    from PIL import Image
    def pieces(b):
        i = 12
        while i < len(b): n = struct.unpack("<I", b[i+4:i+8])[0]; yield b[i:i+4], b[i+8:i+8+n]; i += 8+n+n % 2
    b = open(path, "rb").read(); old = dict(pieces(b)).get(b"ALPH")
    if not old: return
    a = Image.open(path); a.load(); none = Image.new("L", a.size); f = io.BytesIO(); Image.merge("RGB", (none, a.getchannel("A"), none)).save(f, "webp", lossless=True, quality=100, method=6)
    new = bytes([1 | old[0] & 0x30]) + dict(pieces(f.getvalue()))[b"VP8L"][5:]         # 1: packed like a lossless picture's green, without its header, and nothing predicted
    if len(old) - len(new) < len(b) / 100: return                              # not worth a change
    c = b"".join(k + struct.pack("<I", len(d)) + d + bytes(len(d) % 2) for k, d in ((k, new if k == b"ALPH" else d) for k, d in pieces(b))); c = b"RIFF" + struct.pack("<I", len(c) + 4) + b"WEBP" + c
    assert Image.open(io.BytesIO(c)).tobytes() == a.tobytes(); open(path, "wb").write(c); print(os.path.relpath(path, WEB), len(b), "->", len(c), flush=True)

if __name__ == "__main__":
    if sys.argv[1:2] == ["show"]:
        f = os.path.join(WEB, sys.argv[2]); raw = unpack(open(f + ".json").read()); row = ROW[os.path.basename(f)[:-4]]; print(len(raw) // row, "rows of", row)
        print(read_strokes(f)[:20] if os.path.basename(f) in ("canvas.bin", "study.bin", "bridge.bin") else np.frombuffer(raw, np.uint8).reshape(-1, row)[:20])
    elif sys.argv[1:2] == ["alpha"]:
        from multiprocessing import Pool
        Pool(3).map(alpha, [os.path.join(WEB, f) for f in sys.argv[2:]] or sorted(glob.glob(os.path.join(WEB, "*", "*.webp"))), 1)
    else:
        for f in sorted(glob.glob(os.path.join(WEB, "*", "*.bin"))): write(f, open(f, "rb").read()); os.remove(f)
        for f in sorted(glob.glob(os.path.join(WEB, "*", "*.png"))): picture(f); os.remove(f)
