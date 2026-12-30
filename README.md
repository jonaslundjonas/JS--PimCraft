# JS--PimCraft
A light block game clone

## Play
https://jonaslundjonas.github.io/JS--PimCraft/

The game is a web app hosted on GitHub Pages only. Everything it needs is in this repo: no build step, no server, no outside services.

## Where things are
| Path | What |
|---|---|
| `js/config.js` | All tuning: speeds, view distance, mob numbers |
| `js/main.js` | Game loop, mining, building, start/save/load |
| `js/player.js`, `js/input.js` | Player movement and health, keyboard and mouse |
| `js/save.js` | World files (reads the old version 2 files too) |
| `js/world/` | Blocks, textures, terrain, chunks, meshes, collision |
| `js/entities/` | `mob.js` is the base; `bunny.js`, `hotdog.js`; `spawner.js` |
| `lib/`, `fonts/` | three.js and the title font, kept in the repo |
| `js/ui/` | Health and info panel, menu, toolbar |

**New block:** add a tile and an entry in `js/world/blocks.js`.
**New creature:** extend `Mob` in a new file, then add it to `KINDS` in `js/entities/spawner.js`.
