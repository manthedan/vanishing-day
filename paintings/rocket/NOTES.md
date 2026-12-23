# Nocturne in Black and Gold: The Falling Rocket (`rocket`)

James McNeill Whistler, London, 1875. Detroit Institute of Arts.

## What is his, what is invented
- **His:** the canvas itself, cut into 45,000 strokes and stood up in depth; every gold speck, lamp and spark (cut out one by one, `dabs.webp`); the smoke and fire; the three figures on the sand; the stroke library all new ground, river, sky and trees are painted with. The falling rockets are his own two chains of specks, let fall again and again.
- **Second painting:** *Nocturne: Blue and Gold, Old Battersea Bridge* (Tate). His own strokes stand where they line up from the end of the landing stage; the rest of the bridge, up to where it is lost in fog, is new, in strokes from that painting.
- **Invented:** the crowd (shapes little more than one dark sweep), the scaffold behind his rows of lamps, the platform, the landing stage with its lamps, the far bank, the trees, the pavilion behind the frame (Cremorne did have a dancing platform with a pagoda; this one is free).

## What happens
- His sparks hang still until you step in, then finish their fall. After that rockets climb, burst and come down in chains, mirrored in the river; a few specks fall close round you. On the landing stage they go up ahead of you.
- Light swells over about two seconds and fades over many. Never a flash. With "reduced motion" there are about half as many rockets and they are softer.
- **Surprise:** at the end of the landing stage (x > 28.5) the fireworks stop and the night is wiped off and laid again in blue, stroke by stroke. The bridge comes out of the fog; one last rocket falls behind it. At `35.6,58` looking `.95` it meets the real painting. Walk back and the black and gold returns.

## Best places (`x,z,yaw,pitch`)
| | |
|---|---|
| crowd | `-6.5,15,-.2,.05` |
| tower | `-12,24,.15,.05` |
| platform | `-14.5,56.6,1.3,.1` |
| stage | `9,58,1.12,.2` |
| bridge | `35.6,58,.95,.1` (wait about 15 s) |
| pavilion | `2,-6,2.8,.1` (`away:true`) |

## Making it again
`. paintings/rocket/env.sh`, then with `nice $PY`: `build.py` (healing, cutting), `bridge.py` (second painting), `finish.py` (crowd, library, ground, export). `sheet.py` holds the stroke and speck sheets. `ride.sh OUT t1 .. t16` puts 16 moments of the guided walk on one sheet. `SHORE` in `plan.js` is read by `finish.py`: change it there and run `finish.py`.

`draw()` in `world.js` sets its own order: canvas, sky, bridge, reflections, figures and smoke from back to front, figures again into the depth only (so no lamp shines through them), gold.

## Weak spots
- Just inside the frame, the edge of the canvas still shows on the left, where his dark trees meet the new ones.
- Figures dissolve into single hairs when you walk right up to them; smoke is soft close to.
- The painted middle of the bridge has a slightly bluer sky than the new sky round it.
- Lamp posts are plain close up.

## Sources
Both works are in the public domain (Whistler died in 1903); both scans are from Wikimedia Commons, marked public domain. Pages and sizes: `source/rocket.jpg.json`, `source/bridge.jpg.json`.
