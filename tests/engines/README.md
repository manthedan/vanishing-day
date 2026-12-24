# The museum in other engines

    node tests/engines/run.mjs webkit                every world with and without the helper that unpacks pictures, and the colours of all pictures with clear parts, about three minutes
    node tests/engines/run.mjs webkit --old DIR      and against an older museum in DIR/web/
    xvfb-run -a node tests/engines/run.mjs firefox   Firefox needs a window for WebGL

The other tests run in Chrome. This one needs Playwright with WebKit or Firefox (`npx playwright install webkit`); `PLAYWRIGHT=/path/to/node_modules/playwright-core` says where, if it isn't found by itself. Playwright's WebKit is the engine of Safari, but not Safari on a Mac: another graphics driver, other unpacking of pictures.

## What it has found

- **Colour under clear pixels was lost** (WebKit 26.4, however a picture is loaded; since the first day of the museum). Strokes had thin dark seams, `winter` had black patches where the mountains are and `jatte` a black branch. A `.webp` with clear parts holds its colours as a whole picture of their own, so in that engine this one is taken out of the file and unpacked too (`colours` and `together` in `web/engine/gl.js`). Now all 32 are on the card as they are in the file, to the last byte, and all worlds look as they do in Firefox.
- **Pictures full of holes, or with parts of another picture** (WebKit 26.4). A picture that the helper *moves* to the page can arrive before it is finished; it takes a page that uses it at once, as the museum does. Numbers can be moved, and pictures without clear parts are copied.
