# How long a visitor waits

    node tests/speed/run.mjs                     the museum as it is, about ten minutes
    node tests/speed/run.mjs --old DIR           an older one in turns with it, about half an hour; DIR/web/ holds it
    node tests/speed/run.mjs open --setting home one thing, one kind of visitor

An older one to compare with: `mkdir -p /tmp/old && git archive main web | tar -x -C /tmp/old`.

| what | from | to |
|---|---|---|
| `open` drawn | asking for index.html | the hall is on the screen (the card has finished the first picture of it) |
| `open` walk | the same | the picture you stand before lets you in |
| `worlds` load, ready | wanting a world, with nothing of it here | its strokes are laid; it hangs. The hall is drawn meanwhile, as always |
| `stroll` | | walking down the whole hall at 2.6 m/s: the longest frame, how many took longer than 20 ms, and the time spent in those |
| `still` | | the control: one frame of a finished world, from before it and from inside. Nothing about getting ready should change it |
| `memory` | | the most there ever was on the card (counted by the probe of tests/bugs), and the page's own memory |

Three visitors: `full`, this machine as it is; `home`, 50 Mbit/s and 20 ms; `phone`, 10 Mbit/s, 60 ms, a processor four times slower, a finger instead of a mouse and `?hand`. The browser itself plays the slow wire and the slow processor (the last line says whether it could slow workers too). *Cold*: the browser has none of the files. *Warm*: it has all of them. `--zip` packs text on its way, as most hosts do.

`page.js` runs in the page and knows nothing about how the museum gets ready, so that old and new are measured alike. Other jobs on the machine disturb every number: old and new take turns, and the first line to look at is the control.

## Is it still the same

    node tests/speed/digest.mjs --old DIR        about a minute; --hand: as on a phone

For every world, a digest of everything `load()` leaves in it, to the last bit, and of everything `build()` puts on the card, read back from there: each picture in all its sizes, each list of numbers, each program with its settings. The older museum in DIR/web has to give the same ones. Functions may be written differently: that is said, and no fault.
