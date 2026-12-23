import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, f"{HERE}/../../tools"]
from paint import *; import labels as K
q = Painting("victoire", "courtauld.jpg", crop=[(50, 30), (5980, 26), (5964, 4300), (66, 4300)], hor=680, hw=1600*3.2/2/1150, eye=1.6, longest=2600); K.courtauld(q); q.show_labels("c_labels.png")
