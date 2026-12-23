"""Every reed he drew, followed line by line: root, middle, tip, width. In the print they stand exactly where they were; elsewhere the same shapes are sown again."""
from land import *; from scipy.ndimage import maximum_filter
S=2; im=cv2.resize(cv2.imread('build/plate.png'),(1600*S,1055*S),interpolation=cv2.INTER_AREA); L=cv2.GaussianBlur(lab_of(im)[...,0],(0,0),1.); hole=cv2.resize(cv2.imread('build/plate_mask.png',0),(1600*S,1055*S))>40
H,W=L.shape; bg=cv2.GaussianBlur(cv2.morphologyEx(L,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,9))),(0,0),2); ink=np.clip((bg-L)/16,0,1).astype(np.float32); ink[hole]=0; ink[:518*S]=0
# the inked edges of the path, the far shore, the seals are not reeds
no=np.zeros((H,W),np.uint8)
for q in (G.LOW_FAR,G.MID_FAR,G.UP_FAR,[(290,585),(520,577),(700,566),(900,561),(1100,558),(1300,553),(1510,543)],[(940,590),(1030,576),(1090,562)]): cv2.polylines(no,[np.round(np.array(q)*S).astype(np.int32)],False,1,5*S)
cv2.rectangle(no,(1350*S,890*S),(1425*S,1022*S),1,-1); ink0=ink.copy(); ink[no>0]=0
@njit(cache=True)
def follow(ink,used,x,y,a,step,most):
    """Walk along a line of ink from (x, y), turning a little at each step to stay on it."""
    H,W=ink.shape; xs=np.empty(400); ys=np.empty(400); n=0; miss=0; tot=0.
    while n<most:
        best=-1.; ba=a
        for k in range(-5,6):
            b=a+k*.055; s=0.
            for r in range(1,4):
                X=int(x+np.cos(b)*step*r*.8+.5); Y=int(y+np.sin(b)*step*r*.8+.5)
                if 0<=X<W and 0<=Y<H: s+=ink[Y,X]*(1.-.55*used[Y,X])
            s-=abs(k)*.045
            if s>best: best=s; ba=b
        if best<1.15: miss+=1
        else: miss=0
        if miss>1: break
        a=ba; x+=np.cos(a)*step; y+=np.sin(a)*step
        if not (1<x<W-2 and 1<y<H-2): break
        xs[n]=x; ys[n]=y; n+=1; tot+=best
    return xs[:n],ys[:n],tot
used=np.zeros((H,W),np.float32); r=np.random.default_rng(2); ys_,xs_=np.where((ink>.55)&(ink>=maximum_filter(ink,(1,5))-1e-4)); o=r.permutation(len(ys_)); out=[]; ang=np.linspace(-np.pi*.97,-np.pi*.03,48)
for i in o:
    y,x=ys_[i],xs_[i]
    if used[y,x]>.3: continue
    best=(-1,0)                                                # which way does the line run here?
    for a in ang:
        t=np.arange(-9,10)*1.; X=np.clip((x+np.cos(a)*t).astype(int),0,W-1); Y=np.clip((y+np.sin(a)*t).astype(int),0,H-1); s=(ink[Y,X]*(1-.5*used[Y,X])).mean()
        if s>best[0]: best=(s,a)
    if best[0]<.5: continue
    a=best[1]; ux,uy,_=follow(ink,used,float(x),float(y),a,3.,70); dx,dy,_=follow(ink,used,float(x),float(y),a+np.pi,3.,70)
    X=np.r_[dx[::-1],x,ux]; Y=np.r_[dy[::-1],y,uy]; ln=np.hypot(np.diff(X),np.diff(Y)).sum()
    if ln<9*S: 
        cv2.circle(used,(int(x),int(y)),2,1.,-1); continue
    cv2.polylines(used,[np.round(np.stack([X,Y],1)).astype(np.int32)],False,1.,3)
    rise=Y[0]-Y[-1]
    if rise<ln*.35: continue
    k=ink0[np.clip(Y.astype(int),0,H-1),np.clip(X.astype(int),0,W-1)].mean(); out.append([X[0]/S,Y[0]/S,X[len(X)//2]/S,Y[len(Y)//2]/S,X[-1]/S,Y[-1]/S,ln/S,k])
out=np.array(out,np.float32); print('reeds',len(out),'median length',np.median(out[:,6]))
# reeds behind the people and the trees: neighbours' shapes, moved into the gap, and drawn on the plate too
pl=cv2.imread('build/plate.png'); KK=pl.shape[1]/1600; path=np.zeros((1055,1600),np.uint8)
for P in (P1,P2,P3): cv2.fillPoly(path,[np.round(np.array(P,float)).astype(np.int32)],1)
hs=cv2.resize(cv2.imread('build/plate_mask.png',0),(1600,1055))>40; hs[:560]=0; cv2.rectangle(hs8:=hs.astype(np.uint8),(1342,868),(1428,942),1,-1); hs=hs8>0; big=cv2.dilate(hs.astype(np.uint8),np.ones((3,3),np.uint8))>0; Lp=cv2.GaussianBlur(cv2.resize(lab_of(pl)[...,1],(1600,1055)),(0,0),3)
pal=np.median(pl[int(985*KK):int(1000*KK),int(420*KK):int(540*KK)].reshape(-1,3),0); grain=pl[int(985*KK):int(1000*KK)].astype(np.float32); pf=cv2.resize(path*255,(pl.shape[1],pl.shape[0]),interpolation=cv2.INTER_CUBIC); pm=cv2.resize((big*255).astype(np.uint8),(pl.shape[1],pl.shape[0]),interpolation=cv2.INTER_CUBIC)
al=(cv2.GaussianBlur(pf,(0,0),1.2)/255.*(cv2.GaussianBlur(pm,(0,0),2)/255.)); al[:int(560*KK)]=0; g0=cv2.GaussianBlur(pl.astype(np.float32),(0,0),9); det=pl.astype(np.float32)-g0; det[np.abs(det).max(2)>14]=0; pl=pl*(1-al[...,None])+(pal+det)*al[...,None]
ink_c=np.array([104,84,70],np.float32); lay=np.zeros(pl.shape[:2],np.uint8)
for q in (G.LOW_FAR,G.MID_FAR,G.UP_FAR): cv2.polylines(lay,[np.round(np.array(q)*KK*16).astype(np.int32)],False,255,3,cv2.LINE_AA,4)
ys2,xs2=np.where(hs&(path==0)&((Lp<-1.5)|(np.add.outer(np.arange(1055)*0,np.arange(1600))>1330)&(np.add.outer(np.arange(1055),np.arange(1600)*0)>860))); pick=r.permutation(len(ys2)); area=len(ys2); want=int(area/230); new=[]
for i in pick[:want*3]:
    if len(new)>=want: break
    x,y=xs2[i],ys2[i]; d=np.abs(out[:,1]-y)*3+np.abs(out[:,0]-x); j=np.argsort(d)[r.integers(0,14)]; e=out[j].copy()
    if abs(out[j,1]-y)>30: continue
    e[[0,2,4]]+=x-out[j,0]; e[[1,3,5]]+=y-out[j,1]
    if not hs[int(np.clip(e[5]+4,0,1054)),int(np.clip(e[4],0,1599))] and r.random()<.8: continue
    new.append(e)
new=np.array(new,np.float32); print('sown behind',len(new)); out=np.vstack([out,new])
for a in new:
    t=np.linspace(0,1,14)[:,None]; p0,p1,p2=a[0:2],a[2:4]*2-(a[0:2]+a[4:6])/2,a[4:6]; q=(1-t)**2*p0+2*t*(1-t)*p1+t*t*p2
    for k in range(13): cv2.line(lay,tuple(np.round(q[k]*KK*16).astype(int).tolist()),tuple(np.round(q[k+1]*KK*16).astype(int).tolist()),255,2 if k<6 else 1,cv2.LINE_AA,4)
al=cv2.GaussianBlur(lay,(0,0),.7)/255.*cv2.GaussianBlur((cv2.dilate(pm,np.ones((1,1),np.uint8))>128).astype(np.float32),(0,0),1.5)*.8; al[:int(560*KK)]=0; pl=pl*(1-al[...,None])+ink_c*al[...,None]
cv2.imwrite('build/plate2.png',np.clip(pl,0,255).astype(np.uint8)); cv2.imwrite('build/v_plate2.png',cv2.resize(np.clip(pl,0,255).astype(np.uint8)[int(500*KK):],(1800,round(1800*555/1600)),interpolation=cv2.INTER_AREA))
# many lines were traced in pieces: carry each one down to a foot of its own, or it would come apart when seen from the side
Ho=out[:,1]-out[:,5]; zz=(EYE)*F/np.maximum(out[:,1]-HOR,12); need=(.30+.22*r.random(len(out)))*F/zz*np.interp(zz,[7,9,30,90],[.5,1,1.2,1.5]); more=np.clip(need-Ho,0,None); dirx=(out[:,2]-out[:,0])/np.maximum(out[:,1]-out[:,3],2.); dirx=np.clip(dirx,-.5,.5); old=out.copy()
ld0=np.load('build/land.npz'); lnd=ld0['ld']; ld0=ld0['sd']; ld_=lambda x,z: lnd[np.clip((z-Z0)/EXT*N,0,N-1).astype(int),np.clip((x-X0)/EXT*N,0,N-1).astype(int)]; sd_=lambda x,z: ld0[np.clip((z-Z0)/EXT*N,0,N-1).astype(int),np.clip((x-X0)/EXT*N,0,N-1).astype(int)]
for f in (1.,.7,.45,.25):
    todo=(more>1)&(out[:,1]==old[:,1]); nx,ny=old[:,0]-dirx*more*f,old[:,1]+more*f; X,Z=at(nx,ny,0.); fit=todo&(sd_(X,Z)>.55)&(ld_(X,Z)>.62)&(ny<1048); out[fit,0],out[fit,1]=nx[fit],ny[fit]
print('carried down',(out[:,1]!=old[:,1]).mean())
# stand each one where its root meets the ground
ld=np.load('build/land.npz'); sd=ld['sd']
def height(x,z): i=np.clip((x-X0)/EXT*N,0,N-1).astype(int); j=np.clip((z-Z0)/EXT*N,0,N-1).astype(int); return DYKE*(1-smooth(0,BANK,sd[j,i]))
h=np.zeros(len(out)); ok=np.zeros(len(out),bool); rx=np.zeros(len(out)); rz=np.zeros(len(out)); lev=np.linspace(DYKE,0,40)
for l in lev:                                                  # come down the ray until it meets the bank
    x,z=at(out[:,0],out[:,1]-.5,l); t=(~ok)&(height(x,z)>=l-.004); rx[t]=x[t]; rz[t]=z[t]; h[t]=l; ok|=t
keep=ok&(out[:,1]>HOR+20)&(rz<150)&((out[:,1]-out[:,5])*rz/F>.16); out=out[keep]; rx,rz,h=rx[keep],rz[keep],h[keep]; k=rz/F
rows=np.stack([rx,h,rz,(out[:,2]-out[:,0])*k,(out[:,1]-out[:,3])*k,(out[:,4]-out[:,0])*k,(out[:,1]-out[:,5])*k,np.clip(out[:,7],.4,1)],1).astype(np.float32); print('standing',len(rows),'height (m)',np.percentile(rows[:,6],[5,50,95]),'z',np.percentile(rz,[1,50,99]))
# a hundred and twenty eight good ones, for sowing: shapes in units of their own height
hh=rows[:,6]; good=(rz<34)&(out[:,6]>30)&(np.abs(rows[:,5]/hh)<.95)&(np.abs(rows[:,3]/hh)<.7); idx=np.where(good)[0]; idx=r.permutation(idx)[:128]; q=rows[idx]; lib=np.stack([q[:,3]/q[:,6],q[:,4]/q[:,6],q[:,5]/q[:,6],q[:,7]],1).astype(np.float32); print('library from',good.sum(),'lean',lib[:,2].mean())
open(f'{ROOT}/web/worlds/ejiri/reeds.bin','wb').write(np.float32([len(rows),len(lib),0,0]).tobytes()+lib.tobytes()+rows.astype(np.float16).tobytes())
v=np.full((1055*S,1600*S,3),235,np.uint8)
for a in out: t=np.linspace(0,1,12)[:,None]; p0,p1,p2=a[0:2],a[2:4]*2-(a[0:2]+a[4:6])/2,a[4:6]; cv2.polylines(v,[np.round(((1-t)**2*p0+2*t*(1-t)*p1+t*t*p2)*S).astype(np.int32)],False,(90,70,60),2,cv2.LINE_AA)
cv2.imwrite('build/v_reeds.png',cv2.resize(v[500*S:],(1800,round(1800*555/1600)),interpolation=cv2.INTER_AREA)); cv2.imwrite('build/v_ink.png',cv2.resize((255-ink*255).astype(np.uint8)[500*S:],(1800,round(1800*555/1600)),interpolation=cv2.INTER_AREA))
