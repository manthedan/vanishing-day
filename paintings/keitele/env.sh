export PY=python3
export WORLD=keitele PORT=8810
cd /path/to/step-into
# go NAME x z yaw pitch dx dz seconds: stand somewhere, walk for a while, take a picture
go() { tools/look.sh eval "portal.pose($2,$3,$4,$5,{away:true}).then(()=>{for(let i=0;i<$8*20;i++){portal.walk($6/20,$7/20);portal.step(.05)}portal.render();return portal.S.x.toFixed(1)+','+portal.S.z.toFixed(1)})"; tools/look.sh snap $1 >/dev/null; }
