# Wheatstacks (`stacks`)

Claude Monet, 1889 to 1891. One field, two stacks, four of his canvases. The light and the year turn as you walk round them.

| | picture | where it hangs | file |
|---|---|---|---|
| the way in, late summer | *Grainstacks, in Bright Sunlight*, 1890 | [Hill-Stead Museum, Farmington](https://artsandculture.google.com/story/rgWxlt_sCxjKSw) | `source/sunlight.jpg` |
| first easel, white frost at sunrise | *Grainstacks, White Frost Effect*, 1888–89 | Hill-Stead Museum, Farmington | `source/frost.jpg` |
| second easel, golden sky on snow | *Grainstacks: Snow Effect* (also *Haystacks: Snow Effect*), 1891, NG 2283 | [National Galleries of Scotland, Edinburgh](https://www.nationalgalleries.org/art-and-artists/5196/haystacks-snow-effect) | `source/snow_effect.jpg` |
| third easel, violet haze on snow | *Haystacks (Effect of Snow and Sun)*, 1891, 29.100.109 | [Metropolitan Museum, New York](https://www.metmuseum.org/toah/works-of-art/29.100.109) | `source/snow_sun.jpg` |
| leaning in the grass | *Wheatstacks, Snow Effect, Morning*, 1891, 95.PA.63 | [Getty Museum, Los Angeles](https://artsandculture.google.com/asset/NgG54VR6jLlKqw) | `source/snow_morning.jpg` |
| leaning in the grass | *Haystacks, midday*, 1890 | [National Gallery of Australia](https://nga.gov.au/monetjapan/detail.cfm?WorkID=W50) | `source/midday.jpg` |
| the painter in the field | Blanche, from *In the Woods at Giverny: Blanche Hoschedé at Her Easel with Suzanne Hoschedé Reading* | Los Angeles County Museum of Art | `source/blanche.jpg`, [Commons page](https://commons.wikimedia.org/wiki/File:Claude_Monet_-_In_the_Woods_at_Giverny-_Blanche_Hosched%C3%A9_at_Her_Easel_with_Suzanne_Hosched%C3%A9_Reading_-_Google_Art_Project.jpg), "Public domain" |

Monet died in 1926, so the paintings are in the public domain. Every scan was matched to its Commons page by file fingerprint (SHA-1); title, page and licence ("Public domain" for all seven) are in the `.json` next to each file in `source/`.

## What you can do
- Step in and go round the stacks to the right. Summer, frost at sunrise, snow under a golden sky, snow in violet haze, and summer again. Where you stand sets the season, so walking back turns it back. Every stroke turns over at its own moment, like a card, and just before and after it carries some of the other season's colour. Sun, shadows, straw and sky go with it.
- Three easels stand where he stood for the other three pictures. As you come close the canvas opens, and what stands behind it is that painting, stroke for stroke.
- **Surprise.** Past the violet snow Blanche Hoschedé, his stepdaughter, is painting at her own easel, with two more of his stacks leaning in the grass, while the snow melts round her. She stays once you have been round.
- **Movement.** Sky repainted slowly without end, dust over the stubble, glints on the frost, a little snow.
- The tour (66 s) does the whole round and ends at Blanche. You can walk 30 m from the middle; nothing traps you (300 random walks all got home).

## What is his, what is made up
- **His:** all paint. Strokes are cut from the four scans, each season from its own picture. From each painter's place his own strokes lie where he put them. Mean difference to the picture: entrance 5.3/255, frost 4.9, gold 3.3, violet 2.7.
- **Made up, and worth saying aloud:** these are not one place. The frost picture is even from another harvest than the rest. Here the four share one field and one pair of stacks, whose size and place slide a little between the seasons so that each picture fits. The order of the year follows the walk, not the dates.
- **Also made up:** everything beyond the edges of the canvases, the backs of the stacks, the hills and trees all round, the sky overhead, the discs of the sun, and the three easels. Colours come from the picture of that season. That Blanche stood here is made up; she did paint beside him and carried his canvases.

## How it is made
`prep.py` (crops, outlines, what is what), `label.py` (labels), `layout.py` (puts the four painters round one pair of stacks), `figures.py` (Blanche and the leaning canvases), `build.py` (everything served except `world.js`; `build.py maps` skips canvases and strokes).
- `*.bin`: the strokes of the three easel pictures, seven 16-bit numbers each. Kind 12 is a stroke on or right behind a stack's outline, 13 the rest of its rim. Both go early, or they hang in the air when you step aside.
- `bare.webp`: the fields without stacks; in its alpha, how deep inside a painted stack each spot is. `maps.webp`: colours round the stacks, trees and hills. `skydir.webp`: how the sky strokes lie.
- `world.js` has its own programs. `first()` changes the engine's canvas program by replacing text and warns in the console ("stacks: the engine changed") if that text is gone. **Look there first if the entrance goes wrong after an engine change.**

## Numbers
13.4 MB. Strokes: 44,430 solids, 30,000 sky, 56,560 of the entrance picture and about 21,000 of each easel picture (drawn only while that season shows). Frame time at 1600 x 900, waiting for the card: 0.9 ms in the hall, 1.3 to 2.0 ms elsewhere. `look.sh slow` on the busy machine: loading held nothing up in four of the last six runs, and one frame of 63 or 95 ms in the others; building gave one to three frames of 52 to 86 ms. Most of them name no script, so more pauses here won't help (`field` gave 52 to 95 in the same minute). Worth measuring again when the machine is quiet. No console errors.

## Best poses
- `painter`: `0,0,0,0`
- `fire_on_the_straw`: `9.7,14.4,-1.62,.02`
- `frost_easel`: `9.76,20.06,-2.09,0`
- `frost_to_snow`: `-.8,28.6,-2.98,.02`
- `violet_easel`: `-17.68,15.77,-4.62,0`
- `blanche`: `-14.5,1.5,.75,0` with `{away:true}` (z is under 4.4)

## Weak spots
- Close to a stack the straw becomes large, soft strokes, so you are kept 1.5 m off it.
- Close to an easel, for a step or so, the outline of the painted stack comes away in small flecks before ours has taken over.
- The painted sky is calmer than ours, so from some places you can tell where his ends.
- Blanche is a flat cut-out that turns to face you, and does not move.
- Far trees are strokes on a ring. Walk to the edge of the field and they look it.
