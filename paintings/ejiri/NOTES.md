# Ejiri in Suruga Province (Katsushika Hokusai, about 1830–32)

A gust on the Tokaido. The visitor steps over the frame, the wind wakes, and the woman's papers go up in a long curve towards Fuji.

## What is his
- The view from the painter's place: the print itself, with the people, trees, papers, hat and shrine cut out and set at their depth. It differs from the scan by 4.7/255 on average.
- Every figure, the leaves, bushes and bark, about 3,400 reeds traced from the print (the patch under his seal is sown), Fuji and its title. Fuji, the title and the signature sit in the sky and never come nearer.
- The people are his lines and colours, but redrawn larger with fresh edges (`figures.py`), so they stay sharp close up. The three small ones were traced by hand and their outer contour is inked again.
- The letters on the milestone (Sunshu Ejiri) are lifted from his title.

## What is invented
- All land outside the sheet: dykes, water, reed beds, blue hills behind, a bay with sails to the right. Beyond z = 136 the land repeats every 64 m, shifted to the left.
- The sky away from the picture: bare paper with a wiped grey band at the height of his own, and wood rings overhead.
- The sides of the trees, the back of the shrine and its bushes, the milestone.

## What moves
Papers, leaves and reeds follow gusts that come and go. The hat flies about 13 m ahead of the visitor and never lands. Outside the frame everything rests as printed.

## The surprise
At the milestone (14.5, 56.5), eight sheets come down one by one, over about 13 seconds, once the visitor is within 15 m. Each is another of his views of Fuji; the last is the red Fuji, which leans on the stone.

## Sources
- Print: The Metropolitan Museum of Art, New York, image DP141030, CC0 (`source/met141030.jpg`).
- Eight other views: The Cleveland Museum of Art, CC0. 1930.189 (red Fuji), 1940.1002, 1985.325, 1940.999, 1940.997, 1940.998, 1940.1000, 1924.964. Details in `source/views/cma.json`.

## Building
With `$PY` and WORLD=ejiri (see ENGINE.md): masks.py, plate.py, maps.py, reeds.py, cards.py (uses figures.py), export.py. `cmp.py` compares `look/c0.png` with the scan.

## Weak spots
- People are flat cut-outs that turn to the visitor. They sway and flutter but take no steps.
- For about a third of a second after stepping in, the printed papers fade while the flying ones appear, so both show faintly.
- The shrine and bushes change from print to solid shortly after the frame.
- The land far out is plainer than the print, and someone walking for minutes can notice that it repeats.

## Good places
- Path to Fuji: `2.6,11,-.3,0`
- The surprise: `14.4,52.6,0,-.35`
- Traveller and shrine: `2.2,10.6,.35,-.1`
- Back at the frame: `2.8,20,3.6,.15`
- Far country: `8,95,-.2,0`

After the builder finished: the extra boughs now fade in only while the visitor steps over the frame (`stepIn` in print.js). Before, they showed half see-through from the hall.
