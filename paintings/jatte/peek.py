import sys; from prep import *
p = load(); x0, y0, x1, y1 = map(int, sys.argv[2:6]); p.grid(sys.argv[1], step=int(sys.argv[6]) if len(sys.argv) > 6 else 20, box=(x0, y0, x1, y1))
