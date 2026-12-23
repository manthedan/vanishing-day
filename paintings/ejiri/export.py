"""The rest of what the page needs: pictures, paper grain, the sheet with his other views, the numbers."""
from land import *; import shutil; web=f'{ROOT}/web/worlds/ejiri'; jpg=lambda n,i,q:(cv2.imwrite(f'{web}/{n}',i,[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_PROGRESSIVE,1,cv2.IMWRITE_JPEG_OPTIMIZE,1]),print(n,i.shape,round(os.path.getsize(f'{web}/{n}')/1e6,2)))
p=load(); size=lambda i,w:cv2.resize(i,(w,round(w*i.shape[0]/i.shape[1])),interpolation=cv2.INTER_AREA)
jpg('painting.jpg',size(p.full,2048),86); jpg('flat.jpg',size(p.full,900),84); pl=cv2.imread('build/plate2.png'); jpg('plate.jpg',size(pl,3200),84)
# grain: the sky's bare paper, evened out and made to join up with itself
K=pl.shape[1]/1600; x0,y0,s=int(700*K),int(150*K),520; a=pl[y0:y0+s,int(960*K):int(960*K)+s].astype(np.float32).mean(2); a-=cv2.GaussianBlur(a,(0,0),24)
b=pl[int(8*K):int(8*K)+260,int(1130*K):int(1130*K)+s].astype(np.float32).mean(2); b=b-cv2.GaussianBlur(b,(0,0),sigmaX=40,sigmaY=9); b=np.concatenate([b,b[::-1]],0)          # the wood of the block, showing in the dark band
def tile(a,n=512,m=64):
    H,W=a.shape; o=min(m,W-1); a=a[:, :]; r=np.linspace(0,1,8)[None]; out=a[:n,:n].copy() if min(H,W)>=n+8 else cv2.resize(a,(n+8,n+8))[:n,:n].copy(); c=np.roll(np.roll(out,n//2,0),n//2,1); yy,xx=np.mgrid[:n,:n]; d=np.minimum(np.minimum(xx,n-1-xx),np.minimum(yy,n-1-yy)); w=smooth(0,m,d); return (out*w+c*(1-w))/np.sqrt(w*w+(1-w)**2)
A,B=tile(a),tile(b); r=np.random.default_rng(3); n=cv2.GaussianBlur(np.tile(r.normal(0,1,(512,512)).astype(np.float32),(3,3)),(0,0),sigmaX=7,sigmaY=1.6)[512:1024,512:1024]; n/=n.std(); nn=lambda q,g:np.clip(128+q/q.std()*g,0,255).astype(np.uint8)
g=np.dstack([nn(n,42),nn(B,34),nn(A,34)]); cv2.imwrite('build/grain.png',g); jpg('grain.jpg',g,88)
# his other views
V=[('1930.189',(12,10,-8,-10)),('1940.1002',(26,20,-34,-24)),('1985.325',(64,86,-74,-62)),('1924.964',(14,16,-30,-16)),('1940.1000',(10,18,-18,-22)),('1940.998',(14,44,-34,-26)),('1940.997',(12,10,-10,-10)),('1940.999',(22,24,-32,-26))]; CW,CH=512,344; S=np.zeros((CH*2,CW*4,3),np.uint8)
for i,(n,(l,t,rr,bb)) in enumerate(V):
    v=cv2.imread(f'source/views/{n}.jpg'); h,w=v.shape[:2]; v=v[t:h+bb,l:w+rr]; v=cv2.resize(v,(CW,CH),interpolation=cv2.INTER_AREA); f=v.astype(np.float32); lo,hi=np.percentile(f,1,axis=(0,1)),np.percentile(f,99,axis=(0,1)); 
    if i>=3: f=(f-lo*.7)/(np.maximum(hi,1)-lo*.7)*np.array([205,228,244]); 
    S[(i//4)*CH:(i//4+1)*CH,(i%4)*CW:(i%4+1)*CW]=np.clip(f,0,255)
jpg('views.jpg',S,86); L=np.load('build/land.npz'); rows=lambda a:[round(float(v)/255,4) for v in a[::-1]]
# the colour of the sky from row 0 to the horizon, as it is at both sides of the picture
s1=size(pl,1600).astype(np.float32); side=np.dstack([s1[:503,8:60],s1[:503,1530:1592,:][:,:52]]).reshape(503,-1,3); prof=np.median(side,1); prof=cv2.GaussianBlur(prof[:,None],(1,0*2+9),4)[:,0]; prof=prof[np.linspace(4,500,32).astype(int)]
json.dump(dict(cards=json.load(open('build/cards.json')),paper=rows(L['paper']),light=rows(L['light']),dark=rows(L['dark']),sky=[rows(v) for v in prof]),open(f'{web}/scene.json','w'),separators=(',',':')); json.dump([[0,0,0,0,0,100,1,1]],open(f'{web}/canvas.json','w'))
print({f:round(os.path.getsize(f'{web}/{f}')/1e6,2) for f in os.listdir(web)},round(sum(os.path.getsize(f'{web}/{f}') for f in os.listdir(web))/1e6,2),'MB')
