import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
p = Painting("jungle", "surprise.jpg", crop=(.003,.003,.997,.997), hor=630, hw=1.8, eye=1.6)
print(p.W, p.H, p.full.shape)
if len(sys.argv) > 1:
    b = [int(v) for v in sys.argv[2].split(",")]; p.grid(sys.argv[1]+".png", step=int(sys.argv[3]) if len(sys.argv) > 3 else 50, box=b)
else:
    for j in range(3):
        for i in range(3): p.grid(f"g{j}{i}.png", step=50, box=(i*530, j*426, min(1600, i*530+540), min(p.H, j*426+430)))
