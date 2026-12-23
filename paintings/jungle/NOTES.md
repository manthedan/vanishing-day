# Tiger in a Tropical Storm, "Surprised!" (Henri Rousseau, 1891)

## What is his, what is invented
- **His:** the canvas, taken apart into strokes at their own depths, and the tiger, cut out as a flat figure. Nearly every leaf in the forest is a leaf, blade, plume or branch cut from this painting, so his colours and his hard edges stay. The bark comes from his trunks.
- **His too, from another picture:** the Paris behind the glass (houses, chimneys, lamp, the strolling couple, Rousseau with palette and beret) is cut from his self-portrait *Myself: Portrait – Landscape*, 1890.
- **Invented:** what was hidden behind the tiger, all land outside the picture, the way through the forest, the pool, the clearing, the break in the storm sky, the lightning, the hothouse and its label. How far away each leaf stands is a guess.
- **The words on the label** are what Rousseau told the critic Arsène Alexandre in 1910 about the hothouses of the Jardin des Plantes, in the English wording given by [Wikipedia](https://en.wikipedia.org/wiki/Henri_Rousseau). Other translations differ a little, and the French original was not found.

## What happens
- One wind moves everything. Rain slants at all depths and makes rings on the pool. Leaves in your way swing aside and close behind you.
- Soft lightning every 12 to 22 seconds, one slow pulse of about 2.6 seconds. None at all when `calm` is below 1.
- **The tiger's** eye follows you. Come within 2.5 m (3.7 m in the forest) and he springs off, sinks into the grass and turns up at another of eight places near your way.
- **Surprise:** the forest ends at glass and iron. It was a hothouse in Paris all along; it rains there too, and Rousseau stands outside.
- **Walk:** in past the tiger, along the winding way to the pool (-12, 33), the clearing with the open sky (4.7, 48.5), and on to the glass (1, 58.4).

## Best poses
- just inside: "0,3.7,-.3,-.1"
- tiger across the pool: "-8.2,31,-.8,-.1,{steps:12}" (he needs the 12 seconds to get there)
- the sky breaks open: "4.7,48.5,0,.6"
- the hothouse: "1,58.4,-.05,-.08"
- back to the frame: "1.3,12.2,-3,0"

## Checked
- Front view against the scan: mean difference 3.0/255, no colour shift.
- Random walkers: none lost, none stuck, all could get back to the frame.
- Tour: 75 s, at most 1.6 m/s and 41 degrees a second.
- Frame time: 0.15 to 0.6 ms by script, 1.0 to 2.6 ms with the graphics card finished. Up to 6 ms was seen while other jobs kept the card fully busy.
- `look.sh slow`: in the last run three frames of 60 to 66 ms while building, in earlier runs up to 91 ms, always with the machine loaded at 31 to 45. That is a little over the goal of 60. The field gave 58 to 85 ms.
- Phone window 390 x 844 looks fine. No console errors.

## Weak spots
- Leaves right in front of your eyes dissolve with ragged holes, and near leaves sometimes cut through each other along a straight line.
- Some blade tips are blunt.
- The tiger is a flat figure. From the side you can tell.
- The scenery he covered is soft patchwork when he has gone.
- At the first place after the frame, leaves by the way half hide him.
- The Paris houses repeat along the street.

## Files and sources
`. env.sh` first (Python, port, world), then `build.py` (it uses `pieces.py` and `paris.py`). `open.sh` loads the world, `lairs.sh` shows the tiger's places, `film.sh` the tour, `part.sh` the leaves, `walkers.js` and `tour.js` do the measuring.
- *Surprised!*: National Gallery, London. Scan: Wikimedia Commons, "Henri Rousseau - Surprise!.jpg", public domain.
- *Myself: Portrait – Landscape*: National Gallery Prague. Scan: Wikimedia Commons, "Henri Rousseau - Myself- Portrait – Landscape - Google Art Project.jpg", public domain.
- `source/dream.jpg` (*The Dream*, public domain) was only looked at. Nothing from it is in the world.
