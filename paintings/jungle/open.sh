#!/bin/bash
# open.sh [w h] : load the world; say what went wrong and fail if it did not come up
. "$(dirname "$0")/env.sh"; r=$(tools/look.sh open "$@" | grep -v '^✗ *$'); echo "$r" | cut -c1-600 | head -12; echo "$r" | grep -q ready
