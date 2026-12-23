#!/bin/bash
# frames of the tour: tourshots.sh t0 t1 ... (seconds, rising)
L=$(dirname "$0")/l.sh; $L eval "portal.record('jatte')" >/dev/null; last=0; i=0
for t in "$@"; do $L eval "(()=>{const n=Math.round(($t-$last)/.05);for(let i=0;i<n;i++)portal.step(.05);portal.render();return [portal.S.x,portal.S.z,portal.S.yaw].map(v=>v.toFixed(2)).join()})()"; $L snap t$i >/dev/null; last=$t; i=$((i+1)); done
