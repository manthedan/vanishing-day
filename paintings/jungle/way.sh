#!/bin/bash
# way.sh out s0 step : four views walking along the way, looking ahead (s = metres from the canvas)
. "$(dirname "$0")/env.sh"; a=(); for i in 0 1 2 3; do a+=("$(python3 - "$2" "$3" $i <<'P'
import sys,math
P=[[0,3.2],[.35,5],[.9,7],[1.35,10],[1.2,13],[.2,16.5],[-2.2,20],[-4.6,23],[-7.2,26],[-8.6,28.6],[-7.4,32],[-6.4,35.5],[-4.6,38.4],[-1.4,40.6],[2,43],[4.6,46.6],[4.8,50],[3.6,53.4],[1.8,56.6],[.9,60.6]]
def at(s):
    for a,b in zip(P,P[1:]):
        l=math.dist(a,b)
        if s<=l: return [a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l]
        s-=l
    return P[-1]
s=float(sys.argv[1])+float(sys.argv[2])*int(sys.argv[3]); p=at(s); q=at(s+3); print(f"{p[0]:.2f},{p[1]:.2f},{math.atan2(q[0]-p[0],q[1]-p[1]):.2f},0")
P
)"); done; "$(dirname "$0")/shots.sh" $1 "${a[@]}"
