#!/bin/bash
# film.sh out t1 t2 t3 t4 : four frames of the tour at these seconds (rising)
. "$(dirname "$0")/env.sh"; o=$1; shift; tools/look.sh eval "portal.record('jungle')" >/dev/null; n=0
for t in "$@"; do n=$((n+1)); tools/look.sh eval "(async()=>{const S=portal.S;S.frozen=false;let i=0;while(S.tour&&S.tour.t<$t){portal.step(.05);if(++i%60===0)await new Promise(r=>setTimeout(r))}S.frozen=true;portal.render();return 1})()" >/dev/null; tools/look.sh snap q$n >/dev/null; done; tools/look.sh sheet $o q1 q2 q3 q4
