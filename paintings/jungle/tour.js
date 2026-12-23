// Plays the tour in steps: fastest walk and turn, where he is pushed off his way, what the tiger does. Result in window.tourlog
(async()=>{const g=portal,w=g.worlds.get('jungle'),L=g.record('jungle'),S=g.S;let p=null,out={L,vmax:0,wmax:0,pmax:0,off:0,fast:[],turn:[],cat:[]},last='';S.frozen=false;const dt=.05;let n=0;
while(S.tour){const T=S.tour;const a={x:S.x,z:S.z,y:S.yaw,p:S.pitch,w:S.world};g.step(dt);if(a.w===S.world){const v=Math.hypot(S.x-a.x,S.z-a.z)/dt,r=Math.abs(S.yaw-a.y)/dt*57.3,q=Math.abs(S.pitch-a.p)/dt*57.3;out.vmax=Math.max(out.vmax,v);out.wmax=Math.max(out.wmax,r);out.pmax=Math.max(out.pmax,q);if(v>1.65)out.fast.push([+T.t.toFixed(1),+v.toFixed(2)]);if(r>41)out.turn.push([+T.t.toFixed(1),+r.toFixed(0)]);}
const c=w.state.cat,k=c.mode+c.at;if(k!==last){last=k;out.cat.push([+T.t.toFixed(1),k])}if(++n%40===0)await new Promise(r=>setTimeout(r));}
out.fast=out.fast.filter((_,i)=>i%6===0);out.turn=out.turn.filter((_,i)=>i%6===0);window.tourlog=out;})();1
