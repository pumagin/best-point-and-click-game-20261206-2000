[![Make.fun entry](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/competitions/best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/pumagin/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/competitions/best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/pumagin/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/competitions/best-point-and-click-game-20261206-2000)

# The Last Lamp

A point-and-click adventure, painted entirely in code. Mara, apprentice keeper of a lighthouse, on a stormy night: the great lamp has gone out and a ship is coming toward the rocks. Relight it before dawn.

## How it plays

- **Click a hotspot** — the dark lamp, the brass chest, old Bram by the stove, the window over the sea — and Mara walks over and answers. Hotspots glow gold; hover one to see its name.
- **Click an object in the inventory strip** to pick it up, then click where it belongs. Keys `1`–`5` select objects, `Esc` puts one down, `M` mutes the sound.
- **Talk to Bram.** He remembers what you did: return his lost compass and he tells you the lamp's priming rhyme — and hands you the wick.
- **The puzzle, in story order:** unlock the brass chest with the key, find the compass and the flint striker, give the compass to Bram, then oil the lamp, fit the wick, and strike the flint. **Win** when the lamp lights, the beam sweeps the sea, and the ship turns away — *"The light is back."*

## How to run it

No build step, no network: every script, image and sound is a file under `game/` (the rain and the bleeps are generated in code).

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Or any static server: `python3 -m http.server --directory game 8080`, then open `http://localhost:8080` in desktop Chrome.

Deterministic screenshot scenes: `index.html?shot=start|play|end&seed=1` plays the real game forward to a fixed state (title scene, mid-puzzle, lamp lit).

## Files

- `game/index.html` — the page: one canvas, one module script.
- `game/src/config.js` — canvas size, layout, colours, tuning.
- `game/src/state.js` — game state: inventory, flags, Mara, dialogue.
- `game/src/story.js` — hotspots, dialogue lines, puzzle rules, Bram's memory.
- `game/src/render.js` — paints the lamp room, the people, hotspots, inventory, dialogue.
- `game/src/input.js` — mouse click/hover, cursor, keyboard.
- `game/src/audio.js` — WebAudio rain and tones, generated in code.
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots.
- `game/src/main.js` — boot and game loop.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `screenshots/` — three real renders of the game in a browser.

## License

MIT — see [LICENSE](LICENSE).

---

Referral code: `z9221bm1`
