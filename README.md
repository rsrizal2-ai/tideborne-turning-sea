# TIDEBORNE — Court of the Turning Sea

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/rsrizal2-ai/tideborne-turning-sea/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/rsrizal2-ai/tideborne-turning-sea/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

**Bounty:** [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000) on make.fun

A turn-based card duel against **The Drowned Admiral**, fought in a moonlit court
under the sea — where the sea itself is the strongest card on the table.

## The twist: the tide dial

A **tide dial** swings like a pendulum from **−3 to +3**, one step every round:

- **TIDE** (blue, wave) creatures **Surge**: +ATK equal to a positive tide.
- **REEF** (amber, shell) creatures **Anchor**: +ATK equal to a negative tide.
- **STORM** (violet, bolt) creatures **ignore the tide** — always full strength,
  Swift and Splashing, but thinner-bodied.

Live ATK is printed big on every card with its ▲ tide bonus, so the whole board
re-prices itself each round. Time your summons to the dial, hold your Leviathan
for King Tide, or flip the sea outright with **Turn the Tide** — just don't let
the Admiral's reef-wall grow teeth as the water falls.

## The duel

- You: **30 HP**. The Admiral: **34 HP**, a Reef/Storm wall deck, and a
  tide-aware AI that values creatures by live ATK, spends removal on your
  biggest threat, trades up, flips the tide when it hurts him, and checks
  for lethal first.
- **Shells** are energy: +1 per round (max 8), refilled each turn.
- 23 original cards across three suits plus five spells; 24-card decks,
  draw 4, hand max 7, board max 5, fatigue when the sea runs dry.
- Keywords: **Swift** (attacks at once), **Bulwark** (must be attacked first),
  **Splash** (wounds neighbours), **Mend** (heals your hero on arrival).
  Combat is simultaneous — the defender hits back.
- Title screen, both hands on the table (his face-down), hero HP, shells,
  tide dial, suit legend, court record log, win and loss screens with stats.

## Controls

- **Mouse:** click a hand card to play it; click a glowing creature, then its target.
- **Keys:** `1`–`7` play a card, `Enter` end turn, `H` help, `M` mute,
  `R` new duel, `Esc` cancel.

## Run it

Static files, no network, no build step:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Everything is
procedural: canvas-painted art (moonlit sea, gilded frames, vector creature
silhouettes, suit glyphs) and synthesized WebAudio sound (deep-sea drone,
shell chimes, splashes, tide swells). No image or audio files.

## Source outline

- `game/src/cards.js` — the 23-card pool, three suits, both decks.
- `game/src/engine.js` — pure deterministic state machine (seeded PRNG,
  tide pendulum, combat, spells, fatigue); returns events for the renderer.
- `game/src/ai.js` — the Admiral: tide-aware valuation, removal, trades, lethal.
- `game/src/art.js` — procedural painting: backdrop, portraits, 18 creature
  silhouettes, suit glyphs, card backs.
- `game/src/render.js` — 1280×480 court layout, cards, tide dial, screens.
- `game/src/audio.js` — synthesized WebAudio SFX + ambient drone.
- `game/src/main.js` — input, turn flow, effects, `?shot=` screenshot staging.
- `main.ts` + `vendor/makefun-game.ts` — make.fun harness entry (dossier).
- `shots.json` — the four screenshot states (title, duel, win, loss).

MIT licensed. Original idea, art, names and sounds.
