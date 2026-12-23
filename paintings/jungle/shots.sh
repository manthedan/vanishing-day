#!/bin/bash
# shots.sh out "pose" x4 : four views on one sheet
. "$(dirname "$0")/env.sh"; o=$1; shift; i=0; a=(); for p in "$@"; do i=$((i+1)); a+=("q$i" "$p"); done; tools/look.sh shot "${a[@]}"; tools/look.sh sheet $o q1 q2 q3 q4
