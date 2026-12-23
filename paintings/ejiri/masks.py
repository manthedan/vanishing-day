"""Masks of everything that is lifted off the print, at the scan's own size."""
from base import *; import shapes as G
p=load(); K=p.full.shape[1]/1600; HH,WW=p.full.shape[:2]
def poly(*ps,sh=4):
    m=np.zeros((HH,WW),np.uint8)
    for q in ps: cv2.fillPoly(m,[np.round(np.array(q,float)*K*2**sh).astype(np.int32)],255,cv2.LINE_AA,sh)
    return m
def line(pts,w0,w1):
    m=np.zeros((HH,WW),np.uint8); q=np.array(pts,float)
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; t=np.linspace(0,d[-1],int(d[-1]*2)); 
    for x,y,w in zip(np.interp(t,d,q[:,0]),np.interp(t,d,q[:,1]),np.linspace(w0,w1,len(t))): cv2.circle(m,(round(x*K*16),round(y*K*16)),round(w/2*K*16),255,-1,cv2.LINE_AA,4)
    return m
lab=lab_of(p.full); L=cv2.GaussianBlur(lab[...,0],(0,0),.8); B=cv2.GaussianBlur(lab[...,2],(0,0),1.2)
# ink in the sky: darker and bluer than the paper round it
small=cv2.resize(lab,(800,528),interpolation=cv2.INTER_AREA); bg=cv2.morphologyEx(cv2.GaussianBlur(small[...,0],(0,0),1.),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,9))); bg=cv2.GaussianBlur(bg,(0,0),5); bg=cv2.resize(bg,(WW,HH),interpolation=cv2.INTER_CUBIC)
bb=cv2.GaussianBlur(cv2.morphologyEx(small[...,2],cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,9))),(0,0),5); bb=cv2.resize(bb,(WW,HH),interpolation=cv2.INTER_CUBIC)
yy=np.arange(HH)[:,None]/K
ink_L=40.; dark=(bg-L)/np.maximum(bg-ink_L,8); blue=(bb-B)/np.maximum(bb+6,8); ink=np.clip(.6*dark+.55*np.clip(blue,-.3,1.2),0,1.3)
sky_ink=smooth(.40,.62,ink)*255
M={}
M['woman']=poly(G.WOMAN); M['a']=poly(G.MAN_A); M['b']=poly(G.MAN_B); M['r']=poly(G.MAN_R); M['f1']=poly(G.FAR_1); M['f2']=poly(G.FAR_2); M['l']=poly(G.MAN_L); M['hut']=poly(G.HUT); M['grove']=poly(G.GROVE); M['hat']=poly(G.HAT)
for k,v in G.PAPERS.items(): M['p_'+k]=poly(v)
M['t1']=poly(G.T1L+G.T1R[::-1]); M['t2']=poly(G.T2L+G.T2R[::-1])
fuji=line(G.FUJI,7,7); limbs=np.zeros((HH,WW),np.uint8)
for pts,w0,w1,*_ in G.LIMBS: limbs=np.maximum(limbs,line(pts,w0+3,w1+3))
crown=poly(G.CROWN); top=(yy<345)
teal=smooth(4,9,(bb-B)-0*L)*255                                                                # the pale side of a limb
inkc=np.where((crown>0)|(limbs>0),sky_ink,0)*np.where((fuji>0)&(crown==0)&(limbs==0),0,1)
M['limbs']=np.minimum(np.where(limbs>0,np.maximum(sky_ink,teal),0),255).astype(np.uint8)*(yy<375)
M['limbs'][(M['t1']>0)|(M['t2']>0)]=0
M['crown']=np.clip(inkc,0,255).astype(np.uint8); M['crown'][(limbs>0)|(M['t1']>0)|(M['t2']>0)]=0
faint=((ink>.24)&(yy<350)&(cv2.dilate(crown,np.ones((25,25),np.uint8))>0)&(fuji==0)).astype(np.uint8)*255; M['faint']=cv2.morphologyEx(faint,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
# loose leaves in the air, right of the crown
box=np.zeros((HH,WW),bool); box[int(20*K):int(345*K),int(885*K):int(1400*K)]=1; box&=(crown==0)&(M['hat']==0)
for k in G.PAPERS: box&=cv2.dilate(M['p_'+k],np.ones((9,9),np.uint8))==0
n,lb,st,ce=cv2.connectedComponentsWithStats(((sky_ink>120)&box).astype(np.uint8)); fly=[]; mm=np.zeros((HH,WW),np.uint8)
for i in range(1,n):
    if 40<st[i,4]<1200 and st[i,2]>6 and st[i,3]>5: fly.append([st[i,0]/K,st[i,1]/K,st[i,2]/K,st[i,3]/K]); mm[lb==i]=255
M['fly']=np.minimum(cv2.dilate(mm,np.ones((5,5),np.uint8)),sky_ink.astype(np.uint8)); print('flying leaves',len(fly))
np.savez_compressed('build/masks.npz',fly_boxes=np.array(fly),**M)
v=p.full.copy().astype(np.float32); rng=np.random.default_rng(3)
for k,m in M.items():
    if k=='faint': continue
    c=rng.uniform(0,255,3); a=(m/255.*.55)[...,None]; v=v*(1-a)+c*a
v=v.astype(np.uint8); s=lambda n,x0,y0,x1,y1,w=1500: p.save(n,cv2.resize(v[int(y0*K):int(y1*K),int(x0*K):int(x1*K)],(w,round((y1-y0)*w/(x1-x0))),interpolation=cv2.INTER_AREA))
s('m_top.png',440,0,960,400); s('m_low.png',150,560,1330,1055,1800); s('m_right.png',880,0,1460,500)
