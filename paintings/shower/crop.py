"""The print squared up and cut just inside its black border: build/crop.png (4936 wide). Rows and columns elsewhere are in a copy 1600 px wide."""
import cv2, numpy as np, os
D = os.path.dirname(os.path.abspath(__file__)); im = cv2.imread(f"{D}/source/atake.jpg")
q = np.float32([(297, 285), (5234, 285), (5236, 7896), (303, 7896)]); W, H = 4936, 7611
im = cv2.warpPerspective(im, cv2.getPerspectiveTransform(q, np.float32([[0, 0], [W, 0], [W, H], [0, H]])), (W, H), flags=cv2.INTER_CUBIC)
cv2.imwrite(f"{D}/build/crop.png", im); print(im.shape, round(1600*H/W))
