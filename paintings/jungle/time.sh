#!/bin/bash
# time.sh "x,z,yaw,pitch"... : frame time with the graphics card's work included, and by the prescribed command
. "$(dirname "$0")/env.sh"; for p in "$@"; do tools/look.sh eval "(async()=>{await portal.pose($p);const g=portal,c=document.querySelector('canvas').getContext('webgl2'),b=new Uint8Array(4),t=performance.now();for(let i=0;i<60;i++){g.step(.016);g.render();}const a=(performance.now()-t)/60;c.readPixels(0,0,1,1,c.RGBA,c.UNSIGNED_BYTE,b);const m=(performance.now()-t)/60;return '$p  script '+a.toFixed(2)+' ms, with the card '+m.toFixed(2)+' ms'})()"; done
