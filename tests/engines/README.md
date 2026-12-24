# The museum in other engines

    node tests/engines/run.mjs webkit                every world with and without the helper that unpacks pictures, about two minutes
    node tests/engines/run.mjs webkit --old DIR      and against an older museum in DIR/web/
    xvfb-run -a node tests/engines/run.mjs firefox   Firefox needs a window for WebGL

The other tests run in Chrome. This one needs Playwright with WebKit or Firefox (`npx playwright install webkit`); `PLAYWRIGHT=/path/to/node_modules/playwright-core` says where, if it isn't found by itself. Playwright's WebKit is the engine of Safari, but not Safari on a Mac: another graphics driver, other unpacking of pictures.

## What it has found

- **Pictures full of holes, or with parts of another picture** (WebKit 26.4). A picture that the helper *moves* to the page can arrive before it is finished. It needs a page that uses it at once, which the museum does. In that engine the helper hands over a copy (`COPY` in `web/engine/gl.js`): the same to the last byte, and the page stands still for 43 ms with the largest picture of the field, where unpacking it itself takes 346.
- **Colour under clear pixels is lost** (WebKit 26.4, every way of loading a picture). Not mended yet: thin dark seams between the strokes, black patches in `winter` and `jatte`.
