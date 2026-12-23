#!/bin/bash
# part.sh out : leaves make way and close again: before, as you push through, just past (looking back), three seconds later
. "$(dirname "$0")/env.sh"; js(){ tools/look.sh eval "$1" >/dev/null; }
js "(async()=>{await portal.pose(1.2,14,-.28,0,{away:true});for(let i=0;i<40;i++)portal.step(.05);portal.render()})()"; tools/look.sh snap q1 >/dev/null
js "(()=>{const S=portal.S;for(let i=0;i<30;i++){portal.walk?.(-.018,.07);portal.step(.05)}portal.render()})()"; tools/look.sh snap q2 >/dev/null
js "(()=>{portal.S.yaw=Math.PI-.28;portal.step(.03);portal.render()})()"; tools/look.sh snap q3 >/dev/null
js "(()=>{for(let i=0;i<60;i++){portal.walk?.(-.01,.04);portal.step(.05)}portal.render()})()"; tools/look.sh snap q4 >/dev/null; tools/look.sh sheet $1 q1 q2 q3 q4
