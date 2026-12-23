src=open(__file__.replace("test_land","build")).read().split("#--")[0]; exec(src)
sys.path.insert(0,p.dir); import land
O=dict(shore=shore+[(400,521),(1090,556)],ld_top=ld_top,cr_top=cr_top,rs_top=rs_top,lh_top=lh_top,rh_top=rh_top)
X,Z,HH,what=land.make(O,F,HOR)
gy,gx=np.gradient(HH,land.SIZE/land.N); n=np.dstack([-gx,np.ones_like(gx),-gy]); n/=np.linalg.norm(n,axis=2,keepdims=True); sun=np.array([-.045,.35,1.]); sun/=np.linalg.norm(sun); lit=np.clip(n@sun,0,1)
pal={4:(100,185,165),7:(150,190,215),8:(170,150,200),9:(200,175,185),10:(140,130,160),11:(175,140,140),13:(120,160,190)}; C=np.zeros(HH.shape+(3,)); 
for k,v in pal.items(): C[what==k]=np.array(v)/255
C=C*(.45+.75*lit)[...,None]
v=land.view(HH,C,0,3.2,0,0,0,800,431,F/2)   # centre row = 431/2 -> shift: use pitch-free crop
# exact picture-space label check
xs,ys=np.meshgrid(np.arange(2,1600,4),np.arange(2,862,4)); d=land.march(HH,xs,ys,F,HOR,6.41,150,land.SEA_Y).reshape(xs.shape); Xw,Zw=(xs-800)/F*d,d
sea=land.look(HH,Xw,Zw)<land.SEA_Y+.02; k=what[np.clip(((Zw-land.Z0)/land.SIZE*land.N).astype(int),0,land.N-1),np.clip(((Xw-land.X0)/land.SIZE*land.N).astype(int),0,land.N-1)]
col=np.zeros(xs.shape+(3,),np.uint8)
for a,b in pal.items(): col[k==a]=b
col[sea]=(230,200,120); col[d>149]=(240,235,250); sm=cv2.resize(p.small,(400,216))[:215]; edge=cv2.Canny((p.cls*20).astype(np.uint8),10,20); e=cv2.resize(cv2.dilate(edge,np.ones((3,3),np.uint8)),(400,216),interpolation=cv2.INTER_NEAREST)[:215]; c2=cv2.resize(col,(400,215)); c2[e>0]=0
top=np.hstack([cv2.resize(c2,(800,430),interpolation=cv2.INTER_NEAREST),cv2.resize(sm,(800,430))])
hm=cv2.applyColorMap(enc(HH,-12,16),cv2.COLORMAP_TURBO); hm=(hm*(.4+.7*lit)[...,None]).clip(0,255).astype(np.uint8)[::-1]; cv2.imwrite(p.dir+"/look/map.png",hm)
eye=lambda x,z: float(land.look(HH,[x],[z])[0])+1.6
V=lambda x,z,yaw,pitch=0.: land.view(HH,C,x,max(eye(x,z),land.SEA_Y+1.6),z,yaw,pitch,800,430,400.)
rows=[top]+[np.hstack([V(*a),V(*b)]) for a,b in [((0,14,0),(0,14,3.14)),((-3,35,-.6),(4,35,.7)),((0,60,3.14),(22,90,3.0)),((14,106,3.3),((0,-6,3.14))),((-30,10,.6),(35,10,-.6))]]
cv2.imwrite(p.dir+"/look/land.png",np.vstack(rows))
