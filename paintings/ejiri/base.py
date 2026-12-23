"""The scan, squared up. Everything else imports p from here."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
CORNERS = [(108, 77), (3746, 96), (3758, 2496), (90, 2494)]
def adjust(im):                                              # the scan is a little dull: open the paper up slightly, keep the hues
    f = im.astype(np.float32)/255; g = f**.92; g = g*np.array([1.03, 1.045, 1.05], np.float32); return np.clip(g*255, 0, 255).astype(np.uint8)
HOR, HW, EYE = 503., 2.1, 3.45
def load():
    p = Painting("ejiri", "met141030.jpg", crop=CORNERS, hor=HOR, hw=HW, eye=EYE, adjust=adjust)
    for im in (p.full, p.big): im[:7] = im[14:7:-1]          # the paper margin just shows along the top
    p.refresh(); return p
