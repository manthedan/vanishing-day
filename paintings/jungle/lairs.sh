#!/bin/bash
# lairs.sh out i j k l : the tiger in four of his hiding places, seen from the way
. "$(dirname "$0")/env.sh"; o=$1; shift; n=0; for i in "$@"; do n=$((n+1)); tools/look.sh eval "(async()=>{const {LAIRS}=await import('/worlds/jungle/world.js');const [x,z,f,a,b]=LAIRS[$i];await portal.pose(a,b,Math.atan2(x-a,z-b),0,{away:true});const w=portal.worlds.get('jungle');w.state.cat={at:$i,up:1,face:0,dx:0,mode:'sit',t:0};portal.render();return 1})()" >/dev/null; tools/look.sh snap q$n >/dev/null; done; tools/look.sh sheet $o q1 q2 q3 q4
