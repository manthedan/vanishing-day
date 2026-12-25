# Vanishing Day

[![A wheatfield under a dark blue sky, all in thick brushstrokes. Through a picture frame that stands in the wheat you see a museum hall. The r of Varnishing Day has left the title and stands in the field.](web/brand/card.jpg)](https://vanishingday.netlify.app)

**[vanishingday.netlify.app](https://vanishingday.netlify.app)**: a museum in the browser where every painting is a way in. Walk up to a picture and it opens into depth. Step over the frame and you stand inside, and can go anywhere, look back at the hall you came from, and see what the painter never showed.

Varnishing Day was the last day before an exhibition opened. The painters came in to varnish their pictures on the wall, and some of them went on painting. Here the r has already gone in.

![Walking up to Van Gogh's Wheatfield with Crows, over the frame and into the wheat](docs/walk-in.webp)

## Seventeen worlds

| | | |
|---|---|---|
| Vincent van Gogh | [Wheatfield with Crows](https://vanishingday.netlify.app/#field) | Follow the green path. Two more of his pictures stand out in the wheat: |
| | [Daubigny's Garden](https://vanishingday.netlify.app/#garden) | Follow the cat home. |
| | [The Church at Auvers](https://vanishingday.netlify.app/#church) | Both paths go round. |
| Claude Monet | [Wheatstacks](https://vanishingday.netlify.app/#stacks) | The light changes as you walk. |
| Berthe Morisot | [The Harbor at Lorient](https://vanishingday.netlify.app/#harbour) | Cross the plank bridge, then look back. |
| Georges Seurat | [A Sunday on La Grande Jatte](https://vanishingday.netlify.app/#jatte) | Nobody will move. |
| Paul Cézanne | [Mont Sainte-Victoire](https://vanishingday.netlify.app/#victoire) | Go down through the trees to the valley. |
| J. M. W. Turner | [Rain, Steam and Speed](https://vanishingday.netlify.app/#train) | Mind the train. |
| James McNeill Whistler | [The Falling Rocket](https://vanishingday.netlify.app/#rocket) | Walk past the crowd, to the end of the landing stage. |
| Utagawa Hiroshige | [Sudden Shower over Shin-Ōhashi Bridge](https://vanishingday.netlify.app/#shower) | Someone on the other side has been copying. |
| Katsushika Hokusai | [Ejiri in Suruga Province](https://vanishingday.netlify.app/#ejiri) | Hold on to your hat. |
| Gustav Klimt | [Birch Forest](https://vanishingday.netlify.app/#birches) | Look for the first gold leaf. |
| Akseli Gallen-Kallela | [Lake Keitele](https://vanishingday.netlify.app/#keitele) | The water will hold you. |
| Henri Rousseau | [Tiger in a Tropical Storm](https://vanishingday.netlify.app/#jungle) | Push the leaves aside. |
| Harald Sohlberg | [Winter Night in the Mountains](https://vanishingday.netlify.app/#winter) | Your steps stay in the snow. |
| Wassily Kandinsky | [Murnau, Village Street](https://vanishingday.netlify.app/#murnau) | Up the hill, to the very end. |
| Edvard Munch | [The Sun](https://vanishingday.netlify.app/#sun) | Go down to the water, and wait there. |

![Sixteen of the worlds, seen from inside](docs/worlds.jpg)

**Walk me in** takes you on a guided walk. On your own: click the picture to look around, W A S D or the arrow keys to walk, Shift to hurry. On a phone: drag to look, hold the round button to walk. The way out is back through the frame.

## How it works

- **Everything is the painter's own paint.** Each picture is cut into 50,000 to 90,000 strokes, and each stroke is pushed back to where it would stand. From the painter's spot they add up to the painting; from anywhere else they are a place. What he never painted (the ground behind you, the back of the haystack) is laid with a few hundred of the best strokes cut out of the same picture.
- **The doorways are real.** A picture in the hall is a window drawn with the world behind it, and the hall is drawn behind you when you look back out. Worlds can hang inside worlds.
- **No libraries and nothing to build.** Plain JavaScript and WebGL 2; what lies in `web/` is what is served. Opening the page costs about 12 MB, seeing everything about 118 MB.

[ENGINE.md](ENGINE.md) explains the engine and how a world is made. Every world but the first has a `NOTES.md` in `paintings/` on what was found in the picture and what was made of it.

## Run it

```
python3 tools/serve.py          # then open http://127.0.0.1:8791
```

To rebuild a world from its scan you need Python 3.11 or later with `requirements.txt`, and the scan itself: they are too large to keep here, and [CREDITS.md](CREDITS.md) says where each one is. `tools/fetch_scan.py` fetches them from Wikimedia Commons.

| | |
|---|---|
| `web/` | the site: `engine/`, `worlds/`, and `museum.js`, which says what hangs where |
| `paintings/` | the scripts that turn scans into worlds, with notes |
| `briefs/` | what each builder was asked to make |
| `tools/` | painting tools, a small server, screenshots, films |
| `tests/` | [every bug so far](tests/bugs/README.md), tried on every world; [laws](tests/invariants/README.md) of the museum; [Safari's engine and Firefox](tests/engines/README.md); [speed](tests/speed/README.md) |
| `brand/` | the name, the icon and the share picture |

## Who made it

One person with a wish, and Claude Code, Anthropic's coding agent: it wrote the engine, and sent out a builder of its own for each painting. `briefs/` holds what those builders were told.

## Licence

The code is under the [MIT licence](LICENSE), and so is whatever is ours in the strokes cut from the scans. The paintings are in the public domain and belong to everybody. [CREDITS.md](CREDITS.md) lists every scan, and the one photograph with a licence of its own.
