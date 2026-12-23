"""Everything that stands or flies, cut out of the print and packed into one sheet: people, hut, bushes, papers, hat, leaves, the two trees in pieces."""
from land import *; Z=np.load('build/masks.npz'); full=load().full; K=full.shape[1]/1600; HH,WW=full.shape[:2]; items=[]; rng=np.random.default_rng(1)
def push(rgb,core):                                             # carry the colour of the thing itself out past its edge, so no paper shows round it
    core=core.astype(np.uint8); _,lb=cv2.distanceTransformWithLabels(1-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); y,x=np.where(core>0); lut=np.zeros((lb.max()+1,3),np.uint8); lut[lb[y,x]]=rgb[y,x]; return np.where(core[...,None]>0,rgb,lut[lb])
def cut(name,mask,img=None,up=1.,z=None,inset=1,pad=3,trim=0,**kw):
    img=full if img is None else img; mask=cv2.erode(mask,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*trim+1,)*2)) if trim else mask; ys,xs=np.where(mask>60); x0,x1,y0,y1=max(0,xs.min()-pad),min(WW,xs.max()+pad+1),max(0,ys.min()-pad),min(HH,ys.max()+pad+1); a=mask[y0:y1,x0:x1]; rgb=img[y0:y1,x0:x1].copy(); core=a>200
    if inset: core=cv2.erode(core.astype(np.uint8),np.ones((2*inset+1,)*2,np.uint8))
    if core.sum()<12: core=a>150
    rgb=push(rgb,core>0)
    if up!=1: rgb=cv2.resize(rgb,None,fx=up,fy=up,interpolation=cv2.INTER_CUBIC if up>1 else cv2.INTER_AREA); a=cv2.resize(a,(rgb.shape[1],rgb.shape[0]),interpolation=cv2.INTER_CUBIC if up>1 else cv2.INTER_AREA)
    if up>1: rgb=np.clip(rgb.astype(np.float32)*1.7-cv2.GaussianBlur(rgb,(0,0),1.6*up).astype(np.float32)*.7,0,255).astype(np.uint8)
    items.append(dict(name=name,img=np.dstack([rgb,cv2.GaussianBlur(a,(0,0),.7)]),box=[x0/K,y0/K,x1/K,y1/K],z=z,**kw)); return items[-1]
zl=lambda row,lev=DYKE: float((EYE-lev)*F/(row-HOR))
# --- people
from figures import fresh, UP
for n,row in (('woman',1030),('a',1023),('b',989),('r',826),('f1',644),('f2',631),('l',683)): im_,box,_=fresh(n); al=im_[...,3].copy(); items.append(dict(name=n,img=np.dstack([im_[...,:3],al]),box=box,z=zl(row),kind='man'))
# --- the little shrine and what grows round it
poly=lambda q:(lambda m:(cv2.fillPoly(m,[np.round(np.array(q,float)*K*16).astype(np.int32)],255,cv2.LINE_AA,4),m)[1])(np.zeros((HH,WW),np.uint8))
cut('hut',Z['hut'],z=20.,up=1.4,kind='hut'); g=full.copy(); src=g[int(664*K):int(706*K),int(836*K):int(866*K)]; t=np.concatenate([src,src[:,::-1]],1); t=np.concatenate([t,t[::-1]],0); t=np.tile(t,(HH//t.shape[0]+1,WW//t.shape[1]+1,1))[:HH,:WW]
hm=cv2.dilate(Z['hut'],np.ones((7,7),np.uint8)); g=np.where(hm[...,None]>60,t,g); gm=Z['grove'].copy(); top=np.interp(np.arange(WW)/K,[850,868,880,900,915,925],[650,650,657,648,640,625]); gm[(np.arange(HH)[:,None]/K<top[None])&(hm>60)]=0
cut('grove',gm,g,z=19.6,kind='bush')
B={'blue':[(828,668),(832,660),(840,659),(843,654),(850,649),(858,651),(866,649),(872,654),(888,655),(892,680),(886,694),(870,722),(850,719),(838,716),(826,700),(836,690),(826,684)],
   'spray1':[(858,704),(857,694),(862,685),(870,681),(880,684),(886,691),(896,698),(894,706),(886,712),(884,724),(866,722),(853,719)],
   'spray2':[(896,697),(906,690),(906,684),(918,680),(932,682),(946,690),(936,700),(926,706),(926,732),(908,729),(907,706)],
   'spray3':[(948,690),(958,681),(970,676),(985,678),(996,683),(1001,690),(1009,694),(1014,700),(1021,712),(1026,722),(1037,737),(1031,742),(1018,746),(1000,745),(985,743),(966,740),(954,722),(946,704)],
   'pine':[(918,664),(916,640),(918,618),(922,611),(930,603),(935,600),(940,603),(948,609),(952,618),(955,628),(968,632),(971,640),(978,647),(970,650),(964,649),(965,656),(962,663),(958,657),(951,659),(938,662)]}
for n,q in B.items(): cut(n,np.minimum(poly(q),gm),g,z=19.6,kind='bush')
# --- the name of the place out of his title: Su-ru-ga in the right-hand column, E-jiri in the left, set one under the other
def glyphs():
    big=cv2.resize(full[int(178*K):int(276*K),int(84*K):int(136*K)],None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC); g=cv2.GaussianBlur(big.astype(np.float32).min(2),(0,0),1.6); q=K*3; P=lambda x0,y0,x1,y1:g[int((y0-178)*q):int((y1-178)*q),int((x0-84)*q):int((x1-84)*q)]; H=int(112*q/2); W=int(26*q)
    parts=[P(107,181,132.5,204),P(107,204,132.5,227),P(87,221,112,247),P(87,247,112,274)]; out=np.zeros((0,W),np.uint8)
    for a in parts: a=cv2.resize(a,(W,int(a.shape[0]*W/a.shape[1])),interpolation=cv2.INTER_CUBIC); out=np.vstack([out,(255*smooth(178,120,a)).astype(np.uint8)])
    return out
gl=cv2.resize(glyphs(),None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA); items.append(dict(name='glyph',kind='glyph',img=np.dstack([np.full(gl.shape+(3,),(100,75,60),np.uint8),gl]),box=[0,0,0,0]))
# --- papers, hat, single leaves
for n in G.PAPERS: cut('p_'+n,Z['p_'+n],kind='paper')
cut('hat',Z['hat'],kind='hat')
for x,y,w,h in Z['fly_boxes']: 
    m=np.zeros_like(Z['fly']); s=np.s_[max(0,int((y-2)*K)):int((y+h+2)*K),max(0,int((x-2)*K)):int((x+w+2)*K)]; m[s]=Z['fly'][s]; cut('leaf',m,kind='leaf',inset=0)
n,lb,st,_=cv2.connectedComponentsWithStats((Z['crown']>120).astype(np.uint8)); ok=[i for i in range(1,n) if 230<st[i,4]<620 and st[i,2]<44 and st[i,3]<44 and st[i,4]>.42*st[i,2]*st[i,3] and st[i,1]>95*K]
for i in rng.permutation(ok)[:18]: cut('shape',np.where(cv2.dilate((lb==i).astype(np.uint8),np.ones((3,3)))>0,Z['crown'],0),kind='shape',inset=0)
# --- the trees: each limb a strip along its own line, each tuft of leaves a card, all on one gently folded surface
Z0T=7.62; ctl=[]
for pts,w0,w1,tree,d0,d1 in G.LIMBS:
    for t,(x,y) in zip(np.linspace(0,1,len(pts)),pts): ctl.append((x,y,d0+(d1-d0)*t))
ctl+=[(800,195,-.9),(860,190,-.5),(920,230,0),(930,265,.3),(760,130,.4),(880,140,.1),(700,20,.3),(560,30,-.4),(860,60,1.2),(800,20,.8),(540,250,-1.1),(585,140,-.6),(600,85,-.2),(450,400,0),(580,400,0),(700,170,.1),(640,20,-.9)]
ctl=np.array(ctl); from scipy.interpolate import RBFInterpolator; field=RBFInterpolator(ctl[:,:2]/100,ctl[:,2],smoothing=.08,kernel='thin_plate_spline')
occ=np.maximum.reduce([Z['woman']]+[Z['p_'+k] for k in G.PAPERS]); occ=cv2.dilate(occ,np.ones((9,9),np.uint8)); strips=[]
def strip(line,half,mask,z0,z1,name,rel=True,fix=False):
    q=np.array(line,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; t=np.linspace(0,d[-1],int(d[-1]*K)); X=gaussian_filter(np.interp(t,d,q[:,0]),9,mode='nearest'); Y=gaussian_filter(np.interp(t,d,q[:,1]),9,mode='nearest'); tx,ty=np.gradient(X),np.gradient(Y); l=np.hypot(tx,ty); nx,ny=-ty/l,tx/l
    s=np.arange(-half*K,half*K+1)/K; mx=((X[:,None]+nx[:,None]*s)*K).astype(np.float32); my=((Y[:,None]+ny[:,None]*s)*K).astype(np.float32); rgb=cv2.remap(full,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); a=cv2.remap(mask,mx,my,cv2.INTER_LINEAR)
    if fix:                                                     # where her robe or a paper crossed the trunk, more bark
        o=cv2.remap(occ,mx,my,cv2.INTER_LINEAR)>60; src=rgb.copy(); left=o.copy(); 
        for sh in (150,-150,260,-260,380,-380,520,640): sh=int(sh*K/2); r=np.roll(src,sh,0); ro=np.roll(o,sh,0); g2=left&~ro; g2[:max(0,sh)]&=False; rgb[g2]=r[g2]; left&=~g2
    rgb=push(rgb,cv2.erode((a>200).astype(np.uint8),np.ones((9,9) if fix else (3,3),np.uint8))>0) if (a>200).sum()>50 else rgb; n=max(3,int(d[-1]/16)); i=np.linspace(0,len(X)-1,n).astype(int); dep=np.interp(np.linspace(0,1,n),[0,1],[z0,z1]) if not rel else Z0T+field(np.stack([X[i],Y[i]],1)/100)
    items.append(dict(name=name,img=np.dstack([rgb,cv2.GaussianBlur(a,(0,0),.7)]),box=[0,0,0,0],kind='strip',line=[[round(float(v),3) for v in (X[j],Y[j],z)] for j,z in zip(i,dep)],half=half))
mid=lambda A,B_,y0,y1:[(float((np.interp(y,[p[1] for p in A],[p[0] for p in A])+np.interp(y,[p[1] for p in B_],[p[0] for p in B_]))/2),float(y)) for y in np.linspace(y0,y1,60)]
tr=lambda m:cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))); strip(mid(G.T1L,G.T1R,304,1003),26,tr(Z['t1']),Z0T,7.74,'trunk1',False,True); strip(mid(G.T2L,G.T2R,204,1016),30,tr(Z['t2']),Z0T,7.5,'trunk2',False,True)
for i,(pts,w0,w1,*_) in enumerate(G.LIMBS): strip(pts,max(w0,w1)/2+3,Z['limbs'],0,0,f'limb{i}')
c=Z['crown']; ys,xs=np.where(c[::3,::3]>120); P=np.stack([xs,ys],1)*3/K; from scipy.cluster.vq import kmeans2; cen,lab2=kmeans2(P.astype(np.float64),92,seed=3,minit='++'); print('tufts',len(cen))
small=cv2.resize(c,(1600,1055),interpolation=cv2.INTER_AREA); yy,xx=np.mgrid[:1055,:1600]; lb1=np.full((1055,1600),-1,np.int32); sel=yy<340; from scipy.spatial import cKDTree; lb1[sel]=cKDTree(cen).query(np.stack([xx[sel],yy[sel]],1))[1]
# keep whole leaves together: a blob belongs to the tuft that holds most of it
n,bl,st,cc=cv2.connectedComponentsWithStats((c>110).astype(np.uint8)); own=np.array([lb1[min(1054,int(y/K)),min(1599,int(x/K))] for x,y in cc]); whole=(st[:,4]<900); L2=cv2.resize(lb1.astype(np.float32),(WW,HH),interpolation=cv2.INTER_NEAREST).astype(np.int32); w=whole[bl]&(bl>0); L2[w]=own[bl[w]]
for i in range(len(cen)):
    m=np.where(cv2.dilate((L2==i).astype(np.uint8),np.ones((3,3),np.uint8))>0,c,0)
    if (m>120).sum()<150: continue
    it=cut(f'tuft{i}',m,inset=0,kind='tuft'); b=it['box']; ctr=((b[0]+b[2])/2,(b[1]+b[3])/2); it['z']=float(Z0T+np.clip(field(np.array([ctr])/100)[0],-1.6,1.6))
# --- pack
AW=2560; order=sorted(items,key=lambda i:-i['img'].shape[0]); 
for it in order:
    if it['img'].shape[0]>1300 or (it['img'].shape[0]>620 and it['kind']=='strip') : it['img']=np.rot90(it['img']); it['turned']=1
order=sorted(items,key=lambda i:-i['img'].shape[0]); free=[]; y=0; GAP=4; sheets=np.zeros((6000,AW,4),np.uint8); shelves=[]
for it in order:
    h,w=it['img'].shape[:2]; assert w<=AW,(it['name'],w)
    for s in shelves:
        if s[1]>=h and s[2]+w<=AW and h>s[1]*.55: break
    else: s=[y,h,0]; shelves.append(s); y+=h+GAP
    sheets[s[0]:s[0]+h,s[2]:s[2]+w]=it['img']; it['at']=(s[2],s[0],w,h); s[2]+=w+GAP
AH=int(np.ceil(y/64)*64); sheet=sheets[:AH]; a=sheet[...,3]>0; print('sheet',AW,AH,'items',len(items)); assert AH<=4096
sheet[...,:3]=np.where((cv2.dilate(a.astype(np.uint8),np.ones((3,3)))>0)[...,None],sheet[...,:3],np.array([110,90,80],np.uint8)); cv2.imwrite('build/cards.png',sheet)
from PIL import Image; Image.fromarray(cv2.cvtColor(sheet,cv2.COLOR_BGRA2RGBA)).save(f'{ROOT}/web/worlds/ejiri/cards.webp',quality=86,alpha_quality=92,method=6,exact=True); print(os.path.getsize(f'{ROOT}/web/worlds/ejiri/cards.webp')/1e6,'MB')
out=[]
for it in items: x,y,w,h=it['at']; out.append({k:v for k,v in dict(name=it['name'],kind=it['kind'],box=[round(v,2) for v in it['box']],z=it.get('z') and round(it['z'],3),uv=[round(v,5) for v in ((x+.5)/AW,(y+.5)/AH,(x+w-.5)/AW,(y+h-.5)/AH)],turned=it.get('turned'),line=it.get('line'),half=it.get('half')).items() if v is not None})
json.dump(out,open('build/cards.json','w'),separators=(',',':'))
