"""Where the ground is: the path on its dyke, the marsh below it, and how a picture point maps to a place. Shared by maps.py and reeds.py; world.js does the same sums."""
from base import *; import shapes as G
F=1600*3.2/(2*HW); DYKE,BANK=.3,.8; X0,Z0,EXT,N=-90.,-56.,192.,1024; TILE,SHIFT=64.,21.25
def at(px,py,level): z=(EYE-level)*F/(np.asarray(py,float)-HOR); return (np.asarray(px,float)-800)/F*z,z
def world(pts,level=DYKE): a=np.array(pts,float); x,z=at(a[:,0],a[:,1],level); return np.stack([x,z],1)
MORE_NEAR=[(560,1040),(480,1066),(380,1092),(250,1112),(0,1125)]
P1=G.LOW_FAR+[(1143,775),(1150,763)]+[q for q in G.MID_FAR if q[0]>1150]+G.LOW_NEAR+MORE_NEAR[1:]
P2=[q for q in G.MID_FAR if q[0]<=1150]+[(1137,786)]+G.MID_NEAR[::-1]
P3=G.UP_FAR+G.UP_NEAR
# the path goes on where the print stops: x, z in metres
ON=[[(-3.6,7.1),(-5.2,6.9),(-7.2,5.8),(-8.8,3),(-9.4,-1),(-8,-7),(-4,-15),(1,-23),(6,-31),(6.5,-40),(3,-50),(-1,-60)],
    [(-13,24.4),(-17,24.6),(-24,25.7),(-34,30),(-46,31),(-60,27),(-76,28),(-94,33)],
    [(13.2,60.5),(16.2,67),(18.5,72),(20,80),(17,88),(9.5,94),(4.5,101),(6,109),(7,117),(1,125),(-4.6,131.5),(-2.75,136),(-1,142)],
    [(3.2,11.6),(5.2,10.7),(8.4,9.3),(13,9),(20,12),(30,13.5),(45,8.5),(60,9),(80,14),(106,11)],
    [(6,-31),(14,-33),(26,-29),(40,-31),(60,-38),(80,-36),(106,-42)],
    [(-8.6,2.4),(-14,1),(-24,3),(-38,-3),(-54,-4),(-72,3),(-94,0)]]
def spline(p,n=24):
    p=np.array(p,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); t=np.linspace(0,1,n,endpoint=False)[:,None]; out=[]
    for i in range(1,len(q)-2): a,b,c,d=q[i-1:i+3]; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(out+[p[-1:]])
