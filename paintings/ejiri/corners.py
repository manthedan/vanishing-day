import cv2, numpy as np
im=cv2.imread("source/met141030.jpg"); h,w=im.shape[:2]; print(w,h)
c=[im[0:260,0:260],im[0:260,w-260:],im[h-260:,0:260],im[h-260:,w-260:]]
c=[cv2.resize(x,(700,700),interpolation=cv2.INTER_CUBIC) for x in c]
cv2.imwrite("look/corners.png",np.vstack([np.hstack(c[:2]),np.hstack(c[2:])]))
