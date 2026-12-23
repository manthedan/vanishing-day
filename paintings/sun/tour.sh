#!/bin/bash
# Stills from the guided tour: tour.sh name second name second ...
. "$(dirname "$0")/env.sh"; tools/look.sh eval "portal.record('sun')" ; T=0
while [ $# -gt 0 ]; do tools/look.sh eval "(()=>{for(let t=$T;t<$2;t+=.05)portal.step(.05);portal.render();return [portal.S.x,portal.S.z,portal.S.yaw,portal.S.world?.state?.night].map(v=>v?.toFixed?.(2)).join()})()"; tools/look.sh snap $1 >/dev/null; T=$2; shift 2; done
