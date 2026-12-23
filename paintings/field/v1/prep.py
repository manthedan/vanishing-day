"""Step 1: crop the canvas edges off the museum scan and make working sizes."""
import cv2, sys, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = cv2.imread(f"{root}/source/vgm.jpg")
h, w = im.shape[:2]
# The scan shows a sliver of bare canvas at the edges, most of it on the left and at the bottom.
im = im[int(h*.008):int(h*.988), int(w*.006):int(w*.996)]
print("cropped", im.shape)
os.makedirs(f"{root}/build", exist_ok=True)
cv2.imwrite(f"{root}/build/full.png", im, [cv2.IMWRITE_PNG_COMPRESSION, 1])
for n in (4096, 1600):
    s = n / im.shape[1]
    cv2.imwrite(f"{root}/build/p{n}.png", cv2.resize(im, (n, round(im.shape[0]*s)), interpolation=cv2.INTER_AREA))
