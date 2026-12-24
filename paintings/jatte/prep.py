import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
HOR, HW = 212, 1.38
def brighten(im):
    """The scan is a little dark and grey: lift the middle tones and give the colours back a little of their strength."""
    lab = lab_of(im); L = lab[..., 0]/100; L = np.clip((L-.04)/.875, 0, 1)**.82; lab[..., 0] = 100*L; lab[..., 1] *= 1.2; lab[..., 2] *= 1.2
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)*255+.5, 0, 255).astype(np.uint8)
def load(**k): return Painting("jatte", "jatte.jpg", crop=[(14, 12), (3828, 12), (3828, 2544), (14, 2544)], hor=HOR, hw=HW, eye=1.6, adjust=brighten, **k)
