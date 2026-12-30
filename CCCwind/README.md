# CCCwind

A page that estimates how much power the wind farms near Contra Costa County are making,
and which dark hours are windy. It lives at www.playkittycatch.com/CCCwind and has nothing
to do with the game.

| File | What it is |
| --- | --- |
| `index.html` | the whole page |
| `data.json` | the numbers it started with, used only if the newest ones can't be reached |
| `update.mjs` | fetches new numbers (needs Node 20 or later, nothing to install) |

`.github/workflows/ccc-wind.yml` runs `update.mjs` twice a day and saves the result to the
`wind-data` branch, which the page reads. To stop the updates, turn that workflow off under
the repository's Actions tab.

Sources: National Weather Service (forecast), California ISO (state grid wind),
U.S. Energy Information Administration and California Energy Commission (power use).
County use follows a December 2026 pattern in `data.json` and doesn't update by itself.
