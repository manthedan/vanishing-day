# Sudden Shower over Shin-Ohashi Bridge and Atake — Utagawa Hiroshige, 1857

World `shower`. Served from `web/worlds/shower/` (7.3 MB).

## What is Hiroshige's
- What you see from the frame: the sky with its dark band at the top, the flat grey shore of Atake, the water with the blue band at the bottom, the bridge, the six people, the raft and its raftsman, the three cartouches and the rain. The bridge, shore and people are solid things placed so that they fall exactly on the print from `0,0`.
- His lines: every rain line, plank line and contour in the picture was read off the scan (`lines.py`) and is drawn as a line. The rain keeps his two slants everywhere in the world.
- Colours, bokashi, paper and wood grain are measured from the scan.
- The tree tops of Atake follow his outline where the print shows it.

## What is invented
- The hill you stand on (he looks from the air; there was no such hill), its steps, the path, the quay, pines and houses.
- The rest of the bridge beyond the paper, the far bank up close, the woods inland, the river to left and right.
- The far bank is the near bank turned half round about the middle of the river, so that the same view exists from the other side.
- People walk both ways across the bridge and step round you and each other. They are his six figures, cut out and moved as paper puppets.
- The cartouches hang in the air where he put them.

## The surprise
In 1887 Van Gogh painted a copy of this print. As you cross, his strokes take over: the far bank first, then sky, water, deck and people. Walk back and it is a print again. On the far hill stands his painted border with the characters he copied. Go through it and turn round: from `33.75,83.27` looking back you see his picture. All his strokes are cut from the scan of his canvas.

## Sources
- `source/atake.jpg`: Wikimedia Commons, "Hiroshige, Sudden shower over Shin-Ōhashi bridge and Atake, 1857.jpg", 5357×8117. Public domain.
- `source/vangogh.jpg`: Wikimedia Commons, "Brug in de regen (naar Hiroshige) - s0114V1962 - Van Gogh Museum.jpg", 5582×7680. Public domain. Van Gogh Museum, Amsterdam (Vincent van Gogh Foundation).

Nothing else was used.

## Best poses (`x,z,yaw,pitch`)
- first look: `0,0,0,0`
- down the steps: `-4.5,9.5,-.3,-.35`
- among the people: `-3,25.5,.75,-.05`
- Van Gogh takes over: `24,46.5,.98,-.02`
- his picture: `33.75,83.27,3.1416,0`
- his side without the border: `33.75,79.5,3.1416,-.05`

## How it is made
Scripts, in this order: `crop.py`, `rain.py` (splits the rain from the picture), `lines.py`, `vangogh.py`, `build.py`, `export.py` (writes the served files). `parts.py` holds shared pieces.

Served code: `plan.js` (lie of the land, where you can walk), `timber.js` (bridge, banks, houses, pines), `ink.js` (all shaders of the print, and how each surface turns into paint), `folk.js` (people, raft), `vango.js` (his strokes), `world.js` (puts it together, tour).

## Measured on 23 December 2026
- Standing at `0,0,0,0`, the picture differs from the print by 7.65/255 on average (6.85 when shifted by a fifth of a pixel). The aim was 6. The rest sits in the hair-fine rain and contours.
- A frame costs 0.2–0.7 ms, or 1.1–2.2 ms when the graphics card is waited for (seven poses).
- `tools/look.sh slow`: one frame of 59 ms while loading; on a busier machine 60–75 ms.
- 61,900 strokes on solid things (guideline 60,000), 26,000 in the sky. They are drawn only once Van Gogh has begun.
- Random walks: nobody ended up in the water or outside the world, and every spot had a way out. If you keep pressing into the corner between a bridge post and the edge of the quay you stand still until you turn away. Walls, trunks and the sides of his border stop you.

## Weak spots
- The people are flat. Seen from very near they are a little soft, and Van Gogh's versions are re-brushed because they are tiny on his canvas.
- From behind the first frame the dark sky band and the dark blue of the water show that they were laid out for one viewpoint.
- Now and then a few pixels of a sky stroke on his side show as a small comb, where two strokes lie at the same depth.
- On top of the far hill, right behind his border, the grass strokes are thin so that they do not cover his picture.
- The sound was never checked by ear.

## Changed after hand-in

- `waterAt` in `ink.js`: the dark blue along the near bank fades out 34-74 m from the first viewpoint; it ran to the horizon as a hard block.
