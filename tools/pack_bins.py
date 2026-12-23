"""Pack web/worlds/*/*.bin as text (x.bin -> x.bin.json, base64 in quotes) and remove the raw file.
A hosted page doesn't give raw .bin files to visitors on a public link. The engine loads 'x.bin' from 'x.bin.json'.
Run it after any build script that writes a .bin."""
import base64, glob, hashlib, json, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "worlds")
for f in sorted(glob.glob(os.path.join(root, "*", "*.bin"))):
    raw = open(f, "rb").read()
    with open(f + ".json", "w") as o: o.write('"' + base64.b64encode(raw).decode() + '"')
    assert base64.b64decode(json.load(open(f + ".json"))) == raw
    os.remove(f); print(os.path.relpath(f, root), len(raw), hashlib.sha256(raw).hexdigest())
