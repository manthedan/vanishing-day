#!/bin/bash
# look.sh for this world only, whatever the shell has forgotten
export WORLD=jatte PORT=8814; exec "$(cd "$(dirname "$0")/../.." && pwd)/tools/look.sh" "$@"
