# The Church at Auvers (world `church`)

Vincent van Gogh, June 1890, oil on canvas, 94 × 74 cm, Musée d'Orsay, Paris.

## What is the painter's
Everything you see from the frame: the choir with its windows, the tower, the chapel on the right, both transepts, the roofs, the mound in shadow, the fork in the path, the flowers, the two bits of village, the sky inside the canvas, the woman. His picture is laid on a model of the building (`land.py`) and cut into about 87,000 strokes (`canvas.json`). From the start point it matches the scan to 6.3 of 255 per pixel, with no shift in colour; what is left comes from resampling at edges.

## What is invented
- The sides he did not show: both flanks of the nave, the west front with its rose window and door. The plan follows his picture, not a survey of the real church.
- The village, the wall and lane, the wheat on the plateau, the walled cemetery, the valley of the Oise behind the hall side, and the sky outside the canvas.
- All of it is made of strokes cut out of this painting. Only the standing wheat comes from another picture: strokes of *Wheatfield with Crows*, taken from `web/worlds/field`.
- The woman walks a loop of 118 m round the church at 0.52 m/s and stops when a visitor stands in the way. He shows only her back; her front is the same figure with a face and an apron washed in.

## The surprise
The lane behind the church climbs to the wheat and the cemetery. Against the far wall stand two small stones under one ivy: VINCENT and THEO. They are really there. Nothing in the hall says so; the label only mentions the lane.

## Sources and licences
- `source/google.jpg`: Google Art Project, public domain (Wikimedia Commons). Every brush mark comes from this scan.
- `source/dalbera.jpg`: photograph by Jean-Pierre Dalbéra, CC BY 2.0 (Wikimedia Commons). Used only to correct the colours of the scan; no pixel of it is served. **Credit the photographer** wherever the museum lists its sources.
- Wheat strokes: the Van Gogh Museum scan already used for the `field` world, see `paintings/field/source`.

## Building it again
`tools/look.sh` needs `WORLD=church PORT=8802`. From this folder, with the Python that has the museum's packages:
1. `python colour.py` writes `build/church.png` (only after changing the source).
2. `python build.py` writes everything in `web/worlds/church` except `world.js`. It needs `web/worlds/field` to exist, for the wheat.

`labels.py` says what each part of the canvas is, `land.py` holds the ground and the building. The height of the ground is written three times (Python, JS, GLSL); change all three together.

## Known weak spots
- Closer than about 1 m to the choir, his paint is enlarged and looks soft, most of all in the windows.
- The church cannot be entered.
- The woman is a flat figure that turns to face you.
- The foot of the wheat shows a brown band along its edge.
- Seen from the side in the hall, there is a visible change of texture where his canvas ends and the invented strokes begin.
- 9.6 MB, and 61,470 solid strokes: both slightly above the guide.

## Poses
- `start: "0,3.8,0,.05"`
- `right path: "7.4,14.6,-.4,.15"`
- `west front: "17,58,3.75,.1"`
- `cemetery gate: "22,84,0,0"`
- `two stones: "22,104,0,-.16"`
- `from the wheat: "14,90,3.3,.05"`
