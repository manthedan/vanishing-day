# After hours

There is a game hidden in the museum. **Everything in this folder gives it away**, and so does `web/after/`: whoever would like to play should stop reading here.

    node tests/after/rules.mjs                 the rules alone, without a browser: a few seconds
    node tests/after/play.mjs                  somebody who knows the answers plays it all, to all three endings: about two minutes
    node tests/after/play.mjs --phone          the same on a small upright screen
    node tests/after/play.mjs --url https://…  the same in a museum that is served elsewhere

`play.mjs` needs `playwright-core` and Chrome; `PLAYWRIGHT=/path/to/playwright-core` and `CHROME=/path/to/chrome` say where, if they aren't found by themselves. `--shots DIR` keeps pictures on the way.

| file | what it holds |
|---|---|
| `rules.mjs` | What `web/after/logic.js` promises, tried with thousands of walks made up at random: the right way always counts, however slowly or crookedly it is walked; a wrong one never does; nothing can be lost for good. `--seed N` makes up others. |
| `player.js` | The player. It runs in the page and uses what a visitor has: feet (`walk`), eyes, one finger at the middle of the picture, and the buttons. It never sets anything in the game directly. From one picture to the next it goes as the list of paintings does. |
| `play.mjs` | Starts the museum and a browser, sends the player through, and fails if a puzzle can't be solved or the page complains. |

## Where things are, in `web/after/`

`game.js` keeps what has happened (in the browser, under `after-hours`) and stands beside the world the visitor is in. `places/` holds what each picture hides, `logic.js` the rules of the puzzles, `clues.js` what is copied into the daybook, `hall.js` the hall at night, `last.js` the eighteenth picture, `words.js` everything that is written.

The museum itself knows next to nothing of it. `main.js` fetches `game.js` when somebody walks into the wheat, or has played before; a few small openings (`scene.after`, `scene.shut`, `on.step`, `on.walk`, `sound.note`, and `relabel` and `night` in the hall) do the rest. Who never walks into the wheat never downloads any of it.
