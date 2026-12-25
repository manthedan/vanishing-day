# Brief for every builder

*Every world but the first was built by an agent that was given this page and one of the others in this folder. They are kept as they were written; the demo world they speak of is gone, and `web/worlds/keitele` is a better one to learn from.*

You are building one world of a walk-in museum: a web page where every famous painting on the wall is a portal. You walk up, step over the frame and stand inside that painter's world. The wish it began with: famous paintings that you step into as if they were portals to that world, highly stylised and impressionist above all, and be ambitious.

1. Read all of `ENGINE.md` first (what good looks like, rules, coordinates, tools, checklist). Then read `web/worlds/field/world.js`, `paintings/demo/build.py`, `web/worlds/demo/world.js`, `web/engine/brush.js`, `web/engine/world.js`, `web/engine/shaders.js` and `tools/paint.py`. They are dense; the time is well spent.
2. Read your own brief: `briefs/<name>.md`. It is art direction, not law: where the painting tells you something better, follow the painting.
3. Study the scan up close before you plan. Then build, look, and improve, over and over. A first version that works is about a third of the way. Typical good results take 10 to 20 rounds of looking at your own screenshots.
4. Go through the checklist at the end of `ENGINE.md`. Write `paintings/<name>/NOTES.md`.
5. Stop your server and close your browser session. Leave `web/worlds/<name>/` holding only files that are served.

Other builders work beside you on other paintings, in the same folders tree, on the same busy machine. Stay in your own folders, start no subagents, run one heavy job at a time with `nice`, and wait when memory is short. Commons asks for few requests: fetch at most a couple of extra files, at least 30 seconds apart, and if it answers 429, wait some minutes.

Your last message is a report to the lead, at most 250 words: what can be done in this world (movement, surprise, where to walk), 4 to 6 poses that show it at its best as `name: "x,z,yaw,pitch"`, size in MB, frame time, any change you made in `web/engine` or `tools`, and honestly what is still weak.
