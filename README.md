# Vanishing Day

[![A wheatfield under a dark blue sky, all in thick brushstrokes. Through a picture frame that stands in the wheat you see a museum hall. The r of Varnishing Day has left the title and stands in the field.](web/brand/card.jpg)](https://vanishingday.pages.dev)

**[vanishingday.pages.dev](https://vanishingday.pages.dev)**: a museum in the browser where every painting is a way in. Walk up to a picture and it opens into depth. Step over the frame and you stand inside, and can go anywhere, look back at the hall you came from, and see what the painter never showed. Turn the sound on: every world has its own weather, and its own piece of music from around the painter's time.

Varnishing Day was the last day before an exhibition opened. The painters came in to varnish their pictures on the wall, and some of them went on painting. Here the r has already gone in.

[![A few seconds of the trailer: pictures on a museum wall, one after the other, then over the frame of Van Gogh's Wheatfield with Crows and into the wheat, and on through other paintings](docs/trailer.webp)](https://vanishingday.pages.dev/trailer/)

**[Watch the trailer](https://vanishingday.pages.dev/trailer/)**: one minute, with music.

## Seventeen worlds

| | | |
|---|---|---|
| Vincent van Gogh | [Wheatfield with Crows](https://vanishingday.pages.dev/#field) | Follow the green path. Two more of his pictures stand out in the wheat: |
| | [Daubigny's Garden](https://vanishingday.pages.dev/#garden) | Follow the cat home. |
| | [The Church at Auvers](https://vanishingday.pages.dev/#church) | Both paths go round. |
| Claude Monet | [Wheatstacks](https://vanishingday.pages.dev/#stacks) | The light changes as you walk. |
| Berthe Morisot | [The Harbor at Lorient](https://vanishingday.pages.dev/#harbour) | Cross the plank bridge, then look back. |
| Georges Seurat | [A Sunday on La Grande Jatte](https://vanishingday.pages.dev/#jatte) | Nobody will move. |
| Paul Cézanne | [Mont Sainte-Victoire](https://vanishingday.pages.dev/#victoire) | Go down through the trees to the valley. |
| J. M. W. Turner | [Rain, Steam and Speed](https://vanishingday.pages.dev/#train) | Mind the train. |
| James McNeill Whistler | [The Falling Rocket](https://vanishingday.pages.dev/#rocket) | Walk past the crowd, to the end of the landing stage. |
| Utagawa Hiroshige | [Sudden Shower over Shin-Ōhashi Bridge](https://vanishingday.pages.dev/#shower) | Someone on the other side has been copying. |
| Katsushika Hokusai | [Ejiri in Suruga Province](https://vanishingday.pages.dev/#ejiri) | Hold on to your hat. |
| Gustav Klimt | [Birch Forest](https://vanishingday.pages.dev/#birches) | Look for the first gold leaf. |
| Akseli Gallen-Kallela | [Lake Keitele](https://vanishingday.pages.dev/#keitele) | The water will hold you. |
| Henri Rousseau | [Tiger in a Tropical Storm](https://vanishingday.pages.dev/#jungle) | Push the leaves aside. |
| Harald Sohlberg | [Winter Night in the Mountains](https://vanishingday.pages.dev/#winter) | Your steps stay in the snow. |
| Wassily Kandinsky | [Murnau, Village Street](https://vanishingday.pages.dev/#murnau) | Up the hill, to the very end. |
| Edvard Munch | [The Sun](https://vanishingday.pages.dev/#sun) | Go down to the water, and wait there. |

![Sixteen of the worlds, seen from inside](docs/worlds.jpg)

**Walk me in** takes you on a guided walk. On your own: click the picture to look around, W A S D or the arrow keys to walk, Shift to hurry. On a phone: drag to look, hold the round button to walk, slide your thumb up to hurry. The way out is back through the frame.

## How it works

- **Everything is the painter's own paint.** Each picture is cut into 50,000 to 90,000 strokes, and each stroke is pushed back to where it would stand. From the painter's spot they add up to the painting; from anywhere else they are a place. What he never painted (the ground behind you, the back of the haystack) is laid with a few hundred of the best strokes cut out of the same picture.
- **The doorways are real.** A picture in the hall is a window drawn with the world behind it, and the hall is drawn behind you when you look back out. Worlds can hang inside worlds.
- **No libraries and nothing to build.** Plain JavaScript and WebGL 2; what lies in `web/` is what is served. Opening the page costs about 12 MB, seeing everything about 118 MB.

[ENGINE.md](ENGINE.md) explains the engine and how a world is made. Every world but the first has a `NOTES.md` in `paintings/` on what was found in the picture and what was made of it.

## Run it

```
python3 tools/serve.py          # then open http://127.0.0.1:8791
```

To rebuild a world from its scan you need Python 3.11 or later with `requirements.txt`, on Linux or a Mac (on Windows, inside WSL; only Linux has been tried), and the scan itself: they are too large to keep here, and [CREDITS.md](CREDITS.md) says where each one is. `tools/fetch_scan.py` fetches them from Wikimedia Commons.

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

The code is under the [MIT licence](LICENSE), and so is whatever is ours in the strokes cut from the scans. The paintings are in the public domain and belong to everybody. The recordings in `web/music/` have licences of their own, most of them CC BY-SA. [CREDITS.md](CREDITS.md) lists every scan and every recording.
