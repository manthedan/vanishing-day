"""The print with everything taken off that has to move or stand on its own: what lies behind is filled in with the print's own paper and grain."""
from base import *; import shapes as G
p=load(); K=p.full.shape[1]/1600; HH,WW=p.full.shape[:2]; Z=np.load('build/masks.npz'); im=p.full.astype(np.float32)
m=np.zeros((HH,WW),np.uint8)
for k in Z.files:
    if k!='fly_boxes': m=np.maximum(m,cv2.dilate((Z[k]>70).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13) if k not in('crown','limbs','fly') else (11,11))))
for q in G.HEAL_MORE: cv2.fillPoly(m,[np.round(np.array(q)*K).astype(np.int32)],1)
line=np.zeros((HH,WW),np.uint8)
hor=int(496*K); R=np.random.default_rng(5)
def nconv(a,w,sx,sy):
    f=np.dstack([cv2.GaussianBlur(a[...,c]*w,(0,0),sigmaX=sx,sigmaY=sy) for c in range(3)]); g=cv2.GaussianBlur(w,(0,0),sigmaX=sx,sigmaY=sy); return f/np.maximum(g,1e-6)[...,None],g
def fill(im,w,scales):                                          # fine where the paper is near, broad where it is far
    out=None; done=np.zeros(w.shape,np.float32)
    for sx,sy in scales:
        f,g=nconv(im,w,sx,sy); a=np.clip((g-.02)/.12,0,1); out=f if out is None else out; k=np.maximum(done,0); out=out*k[...,None]+f*(1-k)[...,None]; done=np.maximum(done,a)
    return out
# --- sky: rows run level, so fill along them
f=2; sm=cv2.resize(im,(WW//f,HH//f),interpolation=cv2.INTER_AREA); mm=cv2.resize(m,(WW//f,HH//f),interpolation=cv2.INTER_AREA).astype(np.float32); mm=(mm>0).astype(np.float32); top=slice(0,hor//f)
hill=np.zeros_like(mm); cv2.fillPoly(hill,[np.round(np.array([(825,458),(930,432),(1000,466),(1100,505),(1000,503),(880,480)])*K/f).astype(np.int32)],1.)
fujl=np.zeros_like(mm); cv2.polylines(fujl,[np.round(np.array(G.FUJI)*K/f).astype(np.int32)],False,1.,int(5*K/f))
cart=np.zeros_like(mm); cart[int(50*K/f):int(350*K/f),int(74*K/f):int(188*K/f)]=1
w=1-np.maximum.reduce([mm,hill,fujl,cart]); s=fill(sm[top],w[top],[(5,2.2),(14,3),(45,3),(150,3.5),(400,4)])
low=cv2.resize(s,(WW,hor//f*f),interpolation=cv2.INTER_CUBIC); hor=low.shape[0]
# grain: take it from the same rows further along, where nothing is printed
res=im[:hor]-low; free=(cv2.resize(w[top],(WW,hor))>.99)&(cv2.dilate(m[:hor],np.ones((5,5)))==0); grain=np.zeros_like(res); got=np.zeros((hor,WW),bool)
shifts=[int(v*K) for v in (430,-330,520,610,-410,700,820,-250,930,300,200,-180,1010)]
for sh in shifts:
    r=np.roll(res,-sh,1); ok=np.roll(free,-sh,1); xs=np.arange(WW)+sh; ok&=((xs>=4)&(xs<WW-4))[None]; ok=cv2.erode(ok.astype(np.uint8),np.ones((5,5)))>0; t=ok&~got; grain[t]=r[t]; got|=ok
print('sky grain missing',(~got&(m[:hor]>0)).sum())
grain*=np.clip(1-np.abs(grain).mean(2,keepdims=True)/60,.3,1); a=cv2.GaussianBlur(m[:hor].astype(np.float32),(0,0),1.6)[...,None]; a=np.clip(a*1.6,0,1); im[:hor]=im[:hor]*(1-a)+(low+grain)*a
# Fuji's line and the far reeds go on behind the trees
q=np.array(G.FUJI,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; t=np.arange(0,d[-1],.1); X=np.interp(t,d,q[:,0]); Y=np.interp(t,d,q[:,1])
X=gaussian_filter(X,14); Y=gaussian_filter(Y,14); L=lab_of(p.full)[...,0]
hid=np.array([m[min(HH-1,int(y*K)),int(x*K)]>0 for x,y in zip(X,Y)]); dy=np.zeros(len(X))
for i in range(0,len(X),10):                                      # sit exactly on the printed line where it can be seen
    if not hid[max(0,i-40):i+40].any(): c=L[int(Y[i]*K)-9:int(Y[i]*K)+10,int(X[i]*K)-1:int(X[i]*K)+2].mean(1); dk=np.clip(np.median(c)-c-6,0,None); dy[i:i+10]=((np.arange(-9,10)*dk).sum()/max(dk.sum(),1e-3)/K) if dk.sum()>8 else np.nan
    else: dy[i:i+10]=np.nan
ok=~np.isnan(dy); dy=np.interp(np.arange(len(dy)),np.where(ok)[0],dy[ok]); dy=gaussian_filter(dy,25)
near=cv2.dilate(m,np.ones((9,9),np.uint8)); wid=gaussian_filter(R.normal(0,1,len(X)),40); wid=2.25+.35*wid/wid.std(); cov=np.zeros((HH,WW),np.uint8)
for x,y,wd,h in zip(X,Y+dy,wid,hid):
    if near[int(y*K),int(x*K)]: cv2.circle(cov,(round(x*K*16),round(y*K*16)),round(wd/2*K*16),255,-1,cv2.LINE_AA,4)
ink=np.array([98,83,72],np.float32); c=(cv2.GaussianBlur(cov,(0,0),.8)/255.*cv2.GaussianBlur(near.astype(np.float32),(0,0),1.5))[...,None]*(.86+.1*cv2.GaussianBlur(R.normal(0,1,(HH,WW)).astype(np.float32),(0,0),1.2)[...,None]*2); im=im*(1-c)+ink*c
# --- ground: smooth colour from round about, the paper's grain on top. These places are only seen for a moment, over somebody's shoulder.
g=slice(hor-40,HH); Ls=lab_of(sm.astype(np.uint8)); w=(1-mm)*smooth(46,54,Ls[...,0]).astype(np.float32); s=fill(sm,w,[(4,2.5),(10,5),(24,10),(60,16),(150,30)]); low=cv2.resize(s,(WW,HH),interpolation=cv2.INTER_CUBIC); gr=res[int(312*K):int(425*K),int(1125*K):int(1255*K)]; gr=gr-cv2.GaussianBlur(gr,(0,0),12); reps=np.concatenate([gr,gr[::-1]],0); reps=np.concatenate([reps,reps[:,::-1]],1); reps=np.tile(reps,(HH//reps.shape[0]+1,WW//reps.shape[1]+1,1))[:HH,:WW]
a=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.6)*1.6,0,1)[...,None]; a[:hor]=0; im=im*(1-a)+(low+reps*.8)*a
im=np.clip(im,0,255).astype(np.uint8); cv2.imwrite('build/plate.png',im); cv2.imwrite('build/plate_mask.png',m*255)
v=cv2.resize(im,(1800,round(1800*HH/WW)),interpolation=cv2.INTER_AREA); p.save('v_plate.png',v); p.save('v_plate_top.png',cv2.resize(im[:int(420*K),int(420*K):int(1000*K)],(1500,round(1500*420/580)),interpolation=cv2.INTER_AREA))
