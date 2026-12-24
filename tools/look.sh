#!/bin/bash
# Look at a world in a real browser. Run from anywhere; WORLD names the world (and the browser session), PORT its own server.
#   look.sh serve                          start this world's server (leave it running)
#   look.sh open [width height]            open ?world=$WORLD at full quality. Q="..." replaces the whole query
#   look.sh shot name "x,z,yaw,pitch" ...  pose and screenshot into paintings/$WORLD/look/name.png (any arguments of portal.pose)
#   look.sh sheet out a b c d              2 x 2 contact sheet of earlier shots
#   look.sh tour s1 s2 ...                 stills of the guided walk at these seconds (rising), as look/t<second>.png
#   look.sh eval "js"                      run something in the page
#   look.sh snap name                      screenshot of the page as it is
#   look.sh slow                           load this world again and list the frames it held up (see tools/slow.js)
#   look.sh errors | close
WORLD=${WORLD:-field}; PORT=${PORT:-8791}; ROOT=$(cd "$(dirname "$0")/.." && pwd); D=$ROOT/paintings/$WORLD/look; mkdir -p "$D"
export AGENT_BROWSER_SESSION=portal-$WORLD AGENT_BROWSER_ARGS="--no-sandbox,--use-gl=angle,--use-angle=vulkan,--enable-features=Vulkan,--ignore-gpu-blocklist"
ab() { timeout 90 agent-browser "$@"; }
errors() { ab errors; ab console | tr -d '\000' | grep -v 'not hung' | tail -${1:-8}; }
cmd=$1; shift
case $cmd in
  serve) nohup python3 "$ROOT/tools/serve.py" $PORT >"$D/serve.log" 2>&1 & sleep .5; echo "http://127.0.0.1:$PORT/" ;;
  open)
    for try in 1 2 3; do ab open about:blank >/dev/null && ab console --clear >/dev/null && ab set viewport ${1:-1600} ${2:-900} >/dev/null && ab open "http://127.0.0.1:$PORT/?${Q:-world=$WORLD&full}" >/dev/null && break; sleep 2; done
    ab wait --fn "document.body.classList.contains('ready')||!document.getElementById('note').hidden" >/dev/null
    ab eval "document.querySelector('.foot').style.visibility='hidden';document.body.className+'|'+document.getElementById('note').textContent"; errors ;;
  shot) while [ $# -gt 0 ]; do ab eval "portal.pose($2).then(()=>1)" >/dev/null || echo "pose failed: $2"; for try in 1 2 3; do ab screenshot "$D/$1.png" >/dev/null 2>&1 && break; sleep 1; done; [ -f "$D/$1.png" ] || echo "no picture: $1"; shift 2; done; errors 5 ;;
  sheet) o=$1; shift; ffmpeg -y -v error -i "$D/$1.png" -i "$D/$2.png" -i "$D/$3.png" -i "$D/$4.png" -filter_complex "[0]scale=1000:-1[p];[1]scale=1000:-1[q];[2]scale=1000:-1[r];[3]scale=1000:-1[s];[p][q]hstack[a];[r][s]hstack[b];[a][b]vstack" "$D/$o.png" && echo "$D/$o.png" ;;
  snap) ab screenshot "$D/$1.png" >/dev/null && echo "$D/$1.png" ;;
  tour)
    ab eval "portal.record('$WORLD')" >/dev/null; last=0
    for t in "$@"; do ab eval "(()=>{for(let t=$last;t<$t;t+=.05)portal.step(.05);portal.render()})()" >/dev/null; "$0" snap "t$t"; last=$t; done ;;
  eval) ab eval "$@" ;;
  slow) ab eval "$(sed "s/'NAME'/'$WORLD'/" "$ROOT/tools/slow.js")" | sed 's/\\n/\n/g' ;;
  errors) errors 20 ;;
  close) ab close ;;
  *) sed -n 2,12p "$0" ;;
esac
