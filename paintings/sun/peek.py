exec(open(os.path.dirname(os.path.abspath(__file__))+"/build.py").read()) if False else None
import sys; sys.argv=[sys.argv[0]]+sys.argv[1:]
src=open(__file__.replace("peek","build")).read().split("#--")[0]; exec(src)
p.grid(); p.grid("g1.png",50,(0,200,560,560)); p.grid("g2.png",50,(0,440,560,861)); p.grid("g3.png",50,(440,420,1000,861)); p.grid("g4.png",50,(900,440,1600,861)); p.grid("g5.png",50,(1000,200,1600,600))
