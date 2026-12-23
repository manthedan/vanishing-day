"""Compare look/a.png (pose 0,0,0,0) with the painting, and print the painting's mean colour per part."""
from plan import *
p, X, Y = label(); K = p.cls; rgb = p.small[..., ::-1]
for n, m in dict(sky=K == SKY, hill=K == HILL, ridge=K == RIDGE, isle=K == ISLE, far=(K == STILL) & (Y < 280), upright=(K == STILL) & (Y > 310) & (Y < 480), mid=(K == STILL) & (Y > 480) & (Y < 940), band=K == BAND, fleck=K == FLECK).items(): print(n, np.percentile(rgb[m], [15, 50, 85], axis=0).round().astype(int).tolist())
print(compare(p, f"{ROOT}/paintings/keitele/look/a.png"))
