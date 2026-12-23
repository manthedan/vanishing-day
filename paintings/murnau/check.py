"""How far the view from the painter's spot is from the painting. First: WORLD=murnau PORT=8815 tools/look.sh shot x "0,0,0,0". Then, from the project folder: $PY paintings/murnau/check.py"""
import sys; sys.path.insert(0, 'tools')
import cv2, paint
class P: W, H, F, hor = 1600, 1104, 1066.67, 700
p = P(); p.small = cv2.resize(cv2.imread('web/worlds/murnau/painting.jpg'), (p.W, p.H), interpolation=cv2.INTER_AREA); p.save = lambda n, s: cv2.imwrite('paintings/murnau/look/' + n, s)
paint.compare(p, 'paintings/murnau/look/x.png')
