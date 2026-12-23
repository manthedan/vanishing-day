#!/bin/bash
# Ride along the guided walk and put 16 frames of it on one sheet: ride.sh out t1 .. t16 (seconds)
. "$(dirname "$0")/env.sh"; cd "$(dirname "$0")/../.."; o=$1; shift; t=0; L=paintings/rocket/look
tools/look.sh open >/dev/null; tools/look.sh eval "portal.need('rocket').then(()=>portal.record('rocket'))" >/dev/null
for T in "$@"; do tools/look.sh eval "(()=>{for(let i=0;i<$((T-t))*20;i++)portal.step(.05);portal.render()})()" >/dev/null; tools/look.sh snap ride$T >/dev/null; t=$T; done
in=""; f=""; l=""; i=0; for T in "$@"; do in="$in -i $L/ride$T.png"; f="$f[$i]scale=640:360[s$i];"; l="$l|$((i%4*640))_$((i/4*360))"; i=$((i+1)); done
for ((k=0;k<i;k++)); do f="$f[s$k]"; done; ffmpeg -y -v error $in -filter_complex "${f}xstack=inputs=$i:layout=${l:1}" "$L/$o.png"; rm $L/ride*.png; echo "$PWD/$L/$o.png"
