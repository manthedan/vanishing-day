"""Compare look/x.png (a shot of "0,0,0,0") with the painting. Run: python check.py [shot]"""
from labels import *
shot = sys.argv[1] if len(sys.argv) > 1 else "x.png"
compare(painting(), os.path.join(os.path.dirname(os.path.abspath(__file__)), "look", shot))
