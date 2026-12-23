"""Compare look/x.png (a shot of "0,0,0,0") with the painting. Run: python check.py [shot]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from labels import *
compare(painting(), os.path.join(os.path.dirname(os.path.abspath(__file__)), "look", sys.argv[1] if len(sys.argv) > 1 else "x.png"))
