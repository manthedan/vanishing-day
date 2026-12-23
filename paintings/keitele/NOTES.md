# keitele: Akseli Gallen-Kallela, Lake Keitele (1905)

Rebuild, from the project folder, after `. paintings/keitele/env.sh` (sets WORLD, PORT and the Python; the Python path in it is this machine's):
`nice $PY paintings/keitele/build.py` (canvas strokes, library, sky; 15 s with its caches), then `nice $PY paintings/keitele/lake.py` (the ribbons of wind and the rower's course).
Compare: shoot `a` at "0,0,0,0", then `$PY paintings/keitele/check.py`. `plan.py` says what each part of the picture is, `sky.py` paints the sky map. `go` in `env.sh` walks for some seconds and takes a picture.
Served code: `web/worlds/keitele/world.js`.

## His, and mine
- **His:** all canvas strokes seen from the front; the 508 strokes that every invented thing is laid with; the colours of water, wind, rock and wood; the plan of the ribbons inside the picture, read from the canvas and laid flat on the lake; the measure of the reflections (2.5 times as long as the things, taken from the island).
- **Invented:** everything outside the picture: the shore with rocks, pines, firs and birches behind the painter, the woods round the lake, six skerries, the back and inside of the island, a landing on the far side, the sky above his narrow strip, and the course of the ribbons outside the frame. Distances are guesses: island 137–166 m, far shore about 470 m.
- He looked from about five metres up. Out on the lake you stay at 2.8 m, ashore you come down to 1.7 m.

## How the water works
A small mirror picture of the world (640 x 360) is drawn first with the camera turned over, stretched 2.5 times. Every upright stroke on still water takes its colour from it, so the reflections are right wherever you stand, the picture frame's and the boat's too. In the ribbons the strokes are level and matt and mirror almost nothing. Near your feet the upright strokes give way to level flecks.

## What moves
Ribbons drift slowly, light glides over the still water, boughs sway, sky strokes are repainted. Every step sends out rings; the mirror breaks into dabs inside them and heals in about six seconds. Stand still and a faint ring still goes out now and then.

## The surprise
Behind the island, in a bank of haze, an old man rows a small boat, and the ribbon opens behind him: he is the one who draws the bands. Follow him and he rows on ahead, about as fast as you come. Nearer than 44 m he comes apart into strokes, and forms again more than 90 m farther along. The course is a loop of 1.5 km, so he never runs out of lake. He cannot be seen from the frame. The tour (93 s) ends with him in sight.

## Sources
`source/keitele.jpg`, 5422 x 4226, https://commons.wikimedia.org/wiki/File:Akseli_Gallen-Kallela_-_Lake_Keitele%2C_1905.JPG, marked public domain there (he died in 1931). The brief gives it as the National Gallery, London. It came with the brief; I fetched nothing. The link with Väinämöinen's wake also comes from the brief; I did not check it against a source.

## Numbers
10 MB. 61,000 solids (guideline 60,000), 31,200 sky strokes. Script time by the ENGINE.md loop .2 ms; about 1 ms a frame at 1600 x 900 when the graphics card is waited for.
`check.py`: 8.5/255, above the 6 asked for. Colour shift is 0, and it falls to 2.8 after a one-pixel blur, so it is fine canvas texture, not misplaced strokes.
30 random walks of up to 900 steps: nobody got lost, everyone got back to the frame. Nothing in `web/engine` or `tools` was changed.

## Weak
- The woods round the lake are built for a distance. You can come within 9 m of them outside the two landings, and there they are plain dark spires.
- With your face in a tree the needles are large and show magnified canvas weave; bark and moss do so too.
- The painter's island is one dense dark mass. Mine is airier, and you see the change between about 85 and 100 m from the frame.
- The painted bright strip beside the island stands up like a pale patch during the first steps inside.
- Ribbons have rather smooth, rounded ends outside the picture.
- The tour moves faster than ENGINE.md asks (up to 3.4 m/s over open water), because the island is far.
- Tried in a phone-shaped window, not on a real phone.

## Best poses
- first steps on the water: "0,12.4,0,-.05"
- back at the frame and its reflection: "8,40,3.4,.05"
- the island from the water: "12.9,115,.22,0"
- under the pines: "17.7,143,.27,.1"
- the boat between two trunks: "20.7,156,.2,.03"
- the rower: "10,232,.76,-.02,{steps:4}"
- round the island, the boat ahead: "0,150,.5,0,{steps:4}"
