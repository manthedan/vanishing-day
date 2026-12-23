"""Labelled enlargements for tracing: python grids.py name x0 y0 x1 y1 step ..."""
from base import *
def g(p,n,b,step=10,W=1500):
    x0,y0,x1,y1=b; K=p.full.shape[1]/1600; f=W/(x1-x0); v=cv2.resize(p.full[int(y0*K):int(y1*K),int(x0*K):int(x1*K)],(W,round((y1-y0)*f)),interpolation=cv2.INTER_CUBIC)
    for x in range(-(-x0//step)*step,x1,step):
        X=int((x-x0)*f); big=x%50==0; cv2.line(v,(X,0),(X,v.shape[0]),(255,255,255) if big else (220,255,255),2 if big else 1)
        if x%(2*step)==0: cv2.putText(v,str(x),(X+2,12),0,.42,(0,0,0),3); cv2.putText(v,str(x),(X+2,12),0,.42,(255,255,255),1)
    for y in range(-(-y0//step)*step,y1,step):
        Y=int((y-y0)*f); big=y%50==0; cv2.line(v,(0,Y),(W,Y),(255,255,255) if big else (220,255,255),2 if big else 1); cv2.putText(v,str(y),(2,Y-2),0,.42,(0,0,0),3); cv2.putText(v,str(y),(2,Y-2),0,.42,(255,255,255),1)
    p.save(n,v)
if __name__=="__main__":
    p=load(); a=sys.argv[1:]
    while a: g(p,a[0],tuple(int(v) for v in a[1:5]),int(a[5])); a=a[6:]
