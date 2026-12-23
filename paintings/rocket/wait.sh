#!/bin/bash
# run a script, and try again later for as long as the machine is too full
for i in 1 2 3 4 5 6; do nice "$PY" "$@" && exit 0; [ $? -eq 1 ] || exit 2; grep -q . /dev/null; free=$(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo); [ "$free" -ge 5 ] && exit 1; sleep 30; done
