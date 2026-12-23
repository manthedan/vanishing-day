"""Fetch a public-domain scan from Wikimedia Commons: python3 tools/fetch_scan.py <painting> <out.jpg> "<Commons file title>" [max MB]. Prints its licence. Saves into paintings/<painting>/source/."""
import json, os, sys, time, urllib.request, urllib.parse
UA = {"User-Agent": "art-image-fetch/1.0 (generic script)"}; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
name, out, title = sys.argv[1:4]; big = float(sys.argv[4]) if len(sys.argv) > 4 else 60; folder = f"{ROOT}/paintings/{name}/source"; os.makedirs(folder, exist_ok=True)
def ask(url, n=6, give_up=True):
    for k in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180)
        except Exception as e:
            err = e; print("  ", str(e)[:90], flush=True)
            if k < n-1: time.sleep(45*(k+1))
    if give_up: raise SystemExit(f"{title}: {err}")
q = dict(action="query", format="json", titles="File:"+title, prop="imageinfo", iiprop="url|size|extmetadata", iiurlwidth=3840, iiextmetadatafilter="LicenseShortName|Artist|Credit", redirects=1)
page = next(iter(json.load(ask("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(q)))["query"]["pages"].values()))
if "imageinfo" not in page: raise SystemExit(f"no such file: {title}")
i = page["imageinfo"][0]; print(title, i["width"], "x", i["height"], round(i["size"]/1e6, 1), "MB", i["extmetadata"].get("LicenseShortName", {}).get("value"), flush=True)
r = ask(i["url"], 1, False) if i["size"]/1e6 <= big else None                            # the original if they let us, else their largest standard copy that is smaller than it
if r is None:
    size = 3840 if i["width"] > 3840 else 1920; print(f"  taking the {size} px copy", flush=True); time.sleep(20); r = ask(i["thumburl"].replace("/3840px-", f"/{size}px-"), 3)
with r, open(f"{folder}/{out}", "wb") as f:
    while b := r.read(1 << 20): f.write(b)
json.dump(dict(title=title, page="https://commons.wikimedia.org/wiki/File:"+urllib.parse.quote(title.replace(" ", "_")), width=i["width"], height=i["height"], licence=i["extmetadata"].get("LicenseShortName", {}).get("value")), open(f"{folder}/{out}.json", "w"), ensure_ascii=False, indent=1); print("  saved", out, flush=True)
