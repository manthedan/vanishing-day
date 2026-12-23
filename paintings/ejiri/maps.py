"""The ground plan: distance to the path, land or water, how dark the green is. One texel is 19 cm."""
from land import *; import scipy.ndimage as nd
S=3; n=N*S; g=lambda q: np.round((np.asarray(q)-[X0,Z0])/EXT*n*16).astype(np.int32)
m=np.zeros((n,n),np.uint8)
for P in (P1,P2,P3): cv2.fillPoly(m,[g(world(P))],1,cv2.LINE_8,4)
rng=np.random.default_rng(4)
for L in ON:
    q=spline(L); w=.85+.12*np.sin(np.arange(len(q))*.13+rng.uniform(0,6))
    for (x,z),r in zip(q,w): cv2.circle(m,tuple(g((x,z))),int(r/EXT*n*16),1,-1,cv2.LINE_8,4)
# the walk goes on for ever: the strip z 72..136 repeats, a little further to the left each time
sd=(cv2.distanceTransform(1-m,cv2.DIST_L2,5)-cv2.distanceTransform(m,cv2.DIST_L2,5))/n*EXT; sd=cv2.GaussianBlur(sd,(0,0),2.2); sd=cv2.resize(sd,(N,N),interpolation=cv2.INTER_AREA)
c=(np.arange(N)+.5)/N*EXT; xs,zs=np.meshgrid(X0+c,Z0+c); land_h=lambda s: DYKE*(1-smooth(0,BANK,s))
# colours of the print, and what each spot of ground is made of
im=cv2.imread('build/plate.png'); f=2; sm=cv2.resize(im,(1600,1055),interpolation=cv2.INTER_AREA).astype(np.float32); L=lab_of(sm.astype(np.uint8))[...,0]
w=smooth(44,56,L).astype(np.float32)+.01; bl=np.dstack([cv2.GaussianBlur(sm[...,i]*w,(0,0),2.5)/cv2.GaussianBlur(w,(0,0),2.5) for i in range(3)])
t=smooth(700,615,np.arange(1055))[:,None,None].astype(np.float32); bl=bl*(1-t)+cv2.GaussianBlur(bl,(0,0),sigmaX=22,sigmaY=1.4)*t
med=lambda x0,y0,x1,y1:np.median(sm[y0:y1,x0:x1].reshape(-1,3),0)
paper=np.median(np.vstack([sm[1010:1040,20:180].reshape(-1,3),sm[665:690,1040:1110].reshape(-1,3)]),0); light=np.percentile(np.vstack([sm[715:760,480:530].reshape(-1,3),sm[565:585,1200:1400].reshape(-1,3)]),62,axis=0); dark=np.percentile(sm[740:790,1400:1560].reshape(-1,3),60,axis=0)
print('paper',paper[::-1],'light',light[::-1],'dark',dark[::-1])
pic=np.zeros((1055,1600),np.uint8)
for P in (P1,P2,P3): cv2.fillPoly(pic,[np.round(np.array(P,float)).astype(np.int32)],1)
pic=cv2.dilate(pic,np.ones((3,3),np.uint8))
with np.errstate(divide='ignore',invalid='ignore'): px=800+xs/zs*F; py=HOR+(EYE-land_h(sd))*F/zs
inside=(zs>5)&(px>2)&(px<1597)&(py<1052); fx,fy=np.nan_to_num(px).astype(np.float32),np.nan_to_num(py).astype(np.float32); col=cv2.remap(bl.astype(np.float32),fx,fy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
hid=cv2.remap(pic,fx,fy,cv2.INTER_NEAREST)>0; good=inside&~(hid&(sd>-.05)); 
A=np.stack([light-paper,dark-light],1); s=np.einsum('ij,hwj->hwi',np.linalg.pinv(A),col-paper); ld=np.clip(s[...,0],0,1); kk=np.where(ld>.15,np.clip(s[...,1]/np.maximum(ld,.3),0,1.15),0)
ind=nd.distance_transform_edt(~(good&(sd>0)),return_distances=False,return_indices=True); ld,kk=[a[ind[0],ind[1]] for a in (ld,kk)]
# beyond the picture: beds of reeds and strips of still water, longer than they are deep, as he drew them
def noise(sx,sz,seed,per=False):
    r=np.random.default_rng(seed); hx,hz=int(EXT/sx)+3,int(EXT/sz)+3; a=r.random((hz,hx)).astype(np.float32); return cv2.resize(a,None,fx=N*sx/EXT,fy=N*sz/EXT,interpolation=cv2.INTER_CUBIC)[:N,:N]
wet=.6*noise(26,7,1)+.4*noise(11,3.2,2); wl=smooth(.47,.55,wet+.30*np.exp(-np.maximum(sd,0)/3.2)+.05*np.maximum(0,1-np.abs(zs)/30)); wk=np.clip(.12+.75*smooth(.45,.75,.6*noise(18,6,5)+.4*noise(7,2.4,6)),0,1)
far=smooth(58,76,zs); wl=wl*(1-far)+far*smooth(.50,.58,.62*noise(30,6,11)+.38*noise(12,3,12)+.30*np.exp(-np.maximum(sd,0)/3.)); wk*=1-.45*far
edge=np.minimum(np.minimum(px,1600-px)/70,(1055-py)/30); a=np.where(inside,np.clip(edge,0,1),0)*(1-smooth(60,74,zs)); a=cv2.GaussianBlur(a.astype(np.float32),(0,0),1.5)*(zs>6); ld=ld*a+wl*(1-a); kk=kk*a+wk*(1-a)
# make the repeating strip meet itself
iz=lambda z:int(round((z-Z0)/EXT*N)); a0,b0=iz(72),iz(136); sh=SHIFT/EXT*N; T=lambda A,i,dx:cv2.warpAffine(A[i:i+1].astype(np.float32),np.float32([[1,0,dx],[0,1,0]]),(N,1),borderMode=cv2.BORDER_REPLICATE)[0]
B=int(10/EXT*N)
for A in (ld,kk):
    for j in range(B): i=b0-1-j; t=smooth(0,1,1-j/B); A[i]=A[i]*(1-t)+t*T(A,min(a0+0,N-1),-sh)
for A in (ld,kk): A[b0:]=A[b0-1]
ld=cv2.GaussianBlur(ld.astype(np.float32),(0,0),1.); kk=cv2.GaussianBlur(kk.astype(np.float32),(0,0),1.)
out=np.dstack([enc(kk),enc(ld),enc(sd,-4,4)]); cv2.imwrite(p_out:=f"{ROOT}/web/worlds/ejiri/map.png",out); np.savez('build/land.npz',sd=sd,ld=ld,kk=kk,paper=paper,light=light,dark=dark)
print(os.path.getsize(p_out)/1e6,'MB'); sh_=np.where(sd[...,None]<0,paper,paper+(light-paper)*ld[...,None]+(dark-light)*(ld*kk)[...,None]); v=cv2.resize(sh_[::-1].astype(np.uint8),(1400,1400),interpolation=cv2.INTER_AREA)
for q,t in (((0,0),'E'),((0,6.9),'frame'),((14.5,56.5),'stone')): X=int((q[0]-X0)/EXT*1400); Y=1400-int((q[1]-Z0)/EXT*1400); cv2.circle(v,(X,Y),4,(0,0,255),-1); cv2.putText(v,t,(X+6,Y),0,.5,(0,0,255),1)
cv2.imwrite('build/v_map.png',v)
