"""zoom.py shot x0 y0 x1 y1 [scale]: an enlarged piece of look/shot.png, for judging lines."""
import sys, cv2; n,*v=sys.argv[1:]; x0,y0,x1,y1=map(int,v[:4]); k=float(v[4]) if len(v)>4 else 1.8; cv2.imwrite('look/z_%s.png'%n,cv2.resize(cv2.imread(f'look/{n}.png')[y0:y1,x0:x1],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC))
