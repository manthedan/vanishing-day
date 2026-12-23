import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
class Q(Painting):
    pass
import paint
p = Painting("victoire", "courtauld.jpg", crop=[(50, 30), (5980, 26), (5964, 4300), (66, 4300)], hor=680, hw=2.226, eye=1.6)
print(p.F, p.H)
p.grid("c1.png", box=(0, 0, 800, 600), step=50); p.grid("c2.png", box=(800, 0, 1600, 600), step=50); p.grid("c3.png", box=(0, 560, 800, p.H), step=50); p.grid("c4.png", box=(800, 560, 1600, p.H), step=50)
