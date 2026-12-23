"""Labelled enlargements of the scan: look.py x0 y0 x1 y1 name [step]"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
from paint import *
p = Painting("train", "train.jpg", hor=600, hw=1.9, eye=12)
a = sys.argv[1:]
for i in range(0, len(a), 6): p.grid(a[i+4], int(a[i+5]), tuple(int(v) for v in a[i:i+4]))
