import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
p = Painting("victoire", "cleveland.jpg", crop=(.004, .005, .994, .994), hor=800, hw=1.7, eye=2.4)
p.grid("g0.png"); p.grid("g1.png", box=(0, 0, 800, 640), step=50); p.grid("g2.png", box=(800, 0, 1600, 640), step=50); p.grid("g3.png", box=(0, 620, 800, p.H), step=50); p.grid("g4.png", box=(800, 620, 1600, p.H), step=50)
im = cv2.imread(f"{p.dir}/source/courtauld.jpg"); h, w = im.shape[:2]; print(im.shape)
for n, c in dict(tl=(0, 0, 300, 300), tr=(w-300, 0, w, 300), bl=(0, h-300, 300, h), br=(w-300, h-300, w, h)).items(): cv2.imwrite(f"{p.build}/c_{n}.png", im[c[1]:c[3], c[0]:c[2]])
cv2.imwrite(f"{p.build}/corners.png", np.vstack([np.hstack([im[:300, :300], im[:300, -300:]]), np.hstack([im[-300:, :300], im[-300:, -300:]])]))
