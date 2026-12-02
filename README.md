# best-arcade-game-20261201-2000-entry

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Auuuaa/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Auuuaa/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# STARSHARD — Neon Salvage Arcade

Pilot the last salvage skiff through a falling neon void. **Shoot the drift mites, catch the falling starshards, dodge the void mines.** One rule learned in ten seconds, a hundred waves to master.

- **Catch shards, chain combos** — every shard caught raises your score multiplier (up to ×5); let one slip past the bottom and the chain breaks.
- **Graze for risk pay** — skim a void mine or a diving mite without touching it for +25 a time.
- **Escalating waves** — mites, weavers, divers and splitters (which burst into two mites), faster spawns and more mines every wave, with a wave-clear bonus between rounds.
- **Power-ups** — Spread shot (S), Shield (H) and Slow-Mo (T) drop from destroyed mites.
- **Complete arcade HUD** — score across the top, 3 lives as hearts in the top-right corner, wave number top-left, live combo meter, and a game-over card with final score, wave reached, shards caught, best combo, kills and accuracy. Restart is instant with R or Enter.
- **Feel** — same-frame controls (arrows/WASD or mouse steering, Space/click to fire), screen shake, particle bursts, floating score popups, and a fully synthesised WebAudio soundtrack: bass-and-hat loop plus shoot/hit/catch/graze/power-up stingers. No audio files, no network, no assets — every sprite is drawn in code.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Controls: **← → / A D** or **mouse** to fly · **Space / click** to fire · **P** pause · **M** mute · **R / Enter** instant restart.

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/index.html` — page and canvas shell
- `game/src/config.js` — all tuning: speeds, scores, wave escalation, palette
- `game/src/audio.js` — synthesised WebAudio SFX and music loop
- `game/src/input.js` — keyboard + mouse input, edge-triggered actions
- `game/src/entities.js` — entity factories and movement (player, bullets, mites, shards, mines, particles)
- `game/src/waves.js` — wave director: spawn cadence, enemy mix, mine odds
- `game/src/render.js` — canvas drawing: sprites, starfield, HUD, title, game over
- `game/src/game.js` — state machine, scoring, combo, collisions, lives
- `game/src/main.js` — boot and frame loop
- `game/src/shots.js` — screenshot stager (`?shot=title|play|frenzy|over`)
- `screenshots/` — 4 real renders of the game's own code

---

<sub>Entered on [make.fun](https://make.fun/?ref=j8zsssgk&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
