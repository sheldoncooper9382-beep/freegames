# Free Mini Games

A static browser arcade with 37 launchable entries. Serve the repository root
over HTTP (for example, `python -m http.server 8000`) and open
`http://localhost:8000/`. It is also suitable for static hosting such as GitHub
Pages. No build step is needed for the arcade.

## Modernization

* New searchable catalog with genre filters, procedural cover art and local favorites.
* All 37 catalog launch paths exist. Twenty-two previously missing games now have
  their own browser implementation, and the three alternate editions open the
  existing block, brick and snake engines with distinct material/color themes.
* The 12 previously launchable games retain their original mechanics and credits.
  Their drawing code or board/card presentation has been refreshed. Shared styling
  supplies a return-to-arcade link and improved focus indicators.
* Shared new-game code is under `games/shared/`. Original art for the new gameplay
  is procedural. Existing art, audio, source and license files remain in place.
* The original maze-game source directory is preserved; its new playable entry is
  an original lantern-collecting maze, not a recreation of the original commercial
  game. Sky Shield, Color Circuit and Word Vault likewise have original presentation.
* New card games are practice games without real money. Hold’em Practice reveals
  streets and evaluates hands rather than running a betting economy. The idle games
  save progress locally; offline rewards are capped at one hour.

## Checks

`node --check` can validate JavaScript syntax. The optional smoke test runs the
shared-game logic and canvas drawing using a minimal DOM adapter:

```sh
npm install --no-save @napi-rs/canvas
node tests/smoke.cjs
```

It also checks all catalog paths, search and favorite interactions. It is not a
replacement for browser, touch-device, audio or long-session playtesting. In
particular, the existing legacy engines have not been fully regression-tested
in a real browser.
