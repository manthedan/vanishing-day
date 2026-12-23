"""The people, redrawn clean and large. His lines and flat colours are kept, but the edges are cut afresh, as on a new block, so that a visitor can walk right up to them.
fresh(name) gives the picture (BGRA) and how many times larger than the scan it is."""
from land import *
Z=np.load('build/masks.npz'); full=load().full; K=full.shape[1]/1600
# the three small ones, traced by hand along the outside of his line (scan pixels, from the corner given first)
T=dict(f1=(1283,1321,'45,13 52,12 61,13.5 65,11 70,8.5 74,9 77,11 80,9 85,9 88,12 92,16 98,18 99,22 104,23 110,24 115,24.5 122,25 127,22 134,19 142,18 150,20 151,27 158,28 166,30 172,32 176,36 170,40 166,45 162,50 156,52 149,52 149,62 139,63 139,75 137,86 133,91 128,97 121,101 116,104 115,107 108,110 102,110.5 103,118 105,130 105,149 101,150.5 93,147 82,142 80.5,141 77,144 70,142 72,147 67,154 57,152.5 45,151 45,146 54,145.5 60,142 62,137 66,133 69,126 74,117 77,109 76,103 78,99 75,93 68,92 57,90 46,86 41,84 38,88 31,89 25,86 19,80 12,72 8,64 6,55 9,52 12,53 11.5,46 12,38 15,30 20,24 27,19.5 36,16.5'),
 f2=(1448,1286,'29,50 29,43 32,35 37,28 45,21 54,15 62,11.5 68,9.5 74,9.5 78,14 79.5,22 78,30 74,34 80,35 90,33.5 98,35 106,38 112,40 110,33 108,25 111,19 117,15 122,14.5 126,19 130,24 136,27 142,27 152,26 162,25 170,26 174.5,29 175,35 173,41 168,49 163,52 159,56 156,61 150,62 148,68 153,69 163,70 173,75 165,79 158,82 155,88 153,93 146,95 141,100.5 132,99.5 129,103 120,105 112,110.5 106.5,110 107,116 108.5,128 110,142 111.5,156 107,158 95,155 86,151 81,146 82,142 88,142 97,143.5 98.5,140 95,133 89,132 83,139 78,148 76,155 71,159 60,159 48,156 43,151 47,147 60,147 68,143 72,135 77,125 79,115 83,105 91,98 92,88 90,84.5 78,85 66,85 58,84.5 50,84 45,88 47,90 60,90 70,92 77,96 78,102 76,110 72,118 65,125 55,128 44,127 36,124 26,118 18,110 9,102 6.5,96 8,91 14,88 19,84.5 24,86 27,89 31,88 28,84 28,80 33,78 29,73 26,66 26,61 30,60 29,56'),
 l=(491,1394,'16,14 20,13 30,13 37,14 38,17 44,14 52,11 60,9 64,7 70,5.5 76,6.5 82,6 87,9 91,15 94,22 95,25 100,23.5 106,27 112,29 120,31 130,35 140,38 150,39 153,44 151,47 143,45.5 130,42.5 118,39 112,39 104,43 97,47 91,53 84,57 76,60 66,59 62,63 56,68 52,74 52,79 57,83 62,86 64,92 60,97 68,98 71.5,102 70,109 64,114 59,119 56,127 55,129 62,133 65,137 64,141 55,142 45,143 37,145 35,140 38,133 41,130 40,125 41,120 37,121 35,129 31,135 24,139 22,144 20,151 18,155 20,163 19,167 14,166.5 10,161 7,154 7.5,147 11,141 14,134 18,126 23,118 26,112 26,102 20,96 13,88 9,80 10,70 13,62 12,52 14,45 19,42 17,34 15,24'))
for n,(ox,oy,q) in T.items(): q=np.array([v.split(',') for v in q.split()],float)+[ox,oy]; big=np.zeros((200*8,200*8),np.uint8); cv2.fillPoly(big,[np.round((q-[ox-8,oy-8])*8).astype(np.int32)],255); Z=dict(Z) if n=='f1' else Z; m=np.zeros(full.shape[:2],np.uint8); m[oy-8:oy+192,ox-8:ox+192]=cv2.resize(big,(200,200),interpolation=cv2.INTER_AREA); Z[n]=m
UP=dict(f1=4,f2=4,l=4,r=1.6,woman=1.5,a=1.5,b=1.5)
def shock(im,W):                                                # draw every edge together, so that no in-between tones are left along his lines
    im=cv2.GaussianBlur(im,(0,0),W*.5); e=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))
    for _ in range(int(W*1.1)): g=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),W*.8); lp=cv2.Laplacian(g,cv2.CV_32F); im=np.where((lp<-.004)[...,None],cv2.dilate(im,e),np.where((lp>.004)[...,None],cv2.erode(im,e),im))
    return im
def fresh(n,colours=None,pad=6):
    up=UP[n]; far=up==4; W=8 if far else 4; m=Z[n]; ys,xs=np.where(m>60); x0,x1,y0,y1=max(0,xs.min()-pad),xs.max()+pad+1,ys.min()-pad,ys.max()+pad+1; src=full[y0:y1,x0:x1]; m=m[y0:y1,x0:x1]; h,w=m.shape
    src=cv2.fastNlMeansDenoisingColored(src,None,3,6,5,15); big=cv2.resize(src,(w*W,h*W),interpolation=cv2.INTER_CUBIC); big=shock(big,W); lab=cv2.cvtColor(big,cv2.COLOR_BGR2LAB); M=cv2.GaussianBlur(cv2.resize(m,(w*W,h*W),interpolation=cv2.INTER_LINEAR),(0,0),W*.8)>128
    M=cv2.distanceTransform(M.astype(np.uint8),cv2.DIST_L2,5)>W*(1.1 if far else 1.9)
    a=cv2.GaussianBlur(M.astype(np.float32),(0,0),W*.55)>.5
    # flat colours with smooth edges
    k=colours or (10 if far else 12); f=lab.astype(np.float32); P=f[a][::7]; cv2.setRNGSeed(3); _,_,C=cv2.kmeans(P,k,None,(3,60,.2),4,cv2.KMEANS_PP_CENTERS); best=np.full(a.shape,-1e9,np.float32); lab_i=np.zeros(a.shape,np.uint8); d=np.stack([-((f-c)**2).sum(2) for c in C],2); hard=d.argmax(2); sg=W*(.34 if far else .28)
    for i in range(k): s=cv2.GaussianBlur((hard==i).astype(np.float32),(0,0),sg); b=s>best; best[b]=s[b]; lab_i[b]=i
    flat=np.zeros_like(big,np.float32); B=big.astype(np.float32)
    for i in range(k): q=((lab_i==i)&a).astype(np.float32); s2=W*2.2; den=cv2.GaussianBlur(q,(0,0),s2)+1e-3; loc=cv2.GaussianBlur(B*q[...,None],(0,0),s2)/den[...,None]; g=B[(lab_i==i)&a]; g=g.mean(0) if len(g) else np.zeros(3); mixd=np.clip(den[...,None]*6,0,1); loc=loc*mixd+g*(1-mixd); flat[lab_i==i]=loc[lab_i==i]
    # keep a little of the print's own unevenness
    flat+=.25*(cv2.GaussianBlur(B,(0,0),W*.35)-cv2.GaussianBlur(flat,(0,0),W*.35)); 
    # his contour, closed where my outline runs just outside it; it swells and thins
    if 1:
        dist=cv2.distanceTransform(a.astype(np.uint8),cv2.DIST_L2,5)/W; rng=np.random.default_rng(len(n)+ord(n[-1])); wob=cv2.resize(rng.random((9,9) if far else (17,17)).astype(np.float32),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC); orange=cv2.GaussianBlur(lab[...,1].astype(np.float32),(0,0),W)>141; line=smooth(.0,.35,(1.2+1.4*wob if far else .7+1.2*wob)-dist)*(~orange); line=cv2.GaussianBlur(line.astype(np.float32),(0,0),W*.12)[...,None]; flat=flat*(1-line)+np.array([84,66,60],np.float32)*line
    rgb=np.clip(flat,0,255).astype(np.uint8); core=cv2.erode(a.astype(np.uint8),np.ones((3,3),np.uint8))
    _,l2=cv2.distanceTransformWithLabels(1-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); y,x=np.where(core>0); lut=np.zeros((l2.max()+1,3),np.uint8); lut[l2[y,x]]=rgb[y,x]; rgb=np.where(core[...,None]>0,rgb,lut[l2])
    out=cv2.resize(np.dstack([rgb,(a*255).astype(np.uint8)]),(round(w*up),round(h*up)),interpolation=cv2.INTER_AREA); return out,[x0/K,y0/K,x1/K,y1/K],up
if __name__=='__main__':
    bg=np.array([190,220,238],np.float32); show=[]
    for n in sys.argv[1:] or UP: o,box,_=fresh(n); al=o[...,3:]/255.; show.append((o[...,:3]*al+bg*(1-al)).astype(np.uint8)); print(n,o.shape,[round(b,1) for b in box])
    H=max(s.shape[0] for s in show); cv2.imwrite('look/z_g.png',np.hstack([cv2.copyMakeBorder(s,0,H-s.shape[0],0,8,cv2.BORDER_CONSTANT) for s in show]))
