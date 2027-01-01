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
| `js/player.js` | Movement, health and boosts |
| `js/input.js`, `js/gamepad.js` | Keyboard and mouse, game controller |
| `js/weapons.js`, `js/projectiles.js` | Weapons, and everything that flies |
| `js/powerups.js` | Power-ups |
| `js/tnt.js`, `js/hook.js` | Lit TNT, the grappling hook |
| `js/history.js` | Undo in Build mode |
| `js/sky.js` | Day and night, sun, moon, clouds, fog, fireflies |
| `js/bubbles.js` | Creatures caught in a bubble |
| `js/feeding.js`, `js/world/food.js` | Feeding the animals; every food and who likes it |
| `js/world/machines.js`, `js/world/rails.js` | Models of all machines; how rails join up |
| `js/wagons.js`, `js/springs.js`, `js/elevator.js`, `js/turntable.js` | How the machines move |
| `js/world/furniture.js` | Furniture: every model and what it does |
| `help.html`, `js/guide.js`, `js/guidetext.js` | The guide: a page with every tool, creature and item. New things need a line in `guidetext.js` |
| `js/fireworks.js` | Fireworks, and the dots that also make dragon fire |
| `js/entities/bake.js` | Glues the boxes of a creature together, so it draws quickly |
| `js/touch.js` | Touch controls for phones and tablets |
| `js/quality.js` | Finds the best picture each computer or phone can show without stuttering |
| `js/sounds.js`, `js/synth.js` | How every sound effect is made, and the tools for it |
| `js/soundworker.js` | Makes the effects on another thread while the game loads |
| `js/audio.js`, `js/tracks.js` | Plays the effects (stereo, distance, echo) and the ambient music |
| `js/save.js` | World files (reads the old version 2 files too) |
| `js/world/` | Blocks, textures, terrain, chunks, meshes, collision |
| `js/entities/` | Enemies one per file, friendly animals in `farm.js`, `jungle.js`, `fish.js` and `turtle.js` (`swimmer.js` moves the last two). The dog and cat are in `pets.js`, the dragon in `dragon.js`. `mob.js` is the base, `spawner.js` decides what appears |
| `js/birds.js`, `js/weather.js` | Birds in the sky; snow, leaves and blossom |
| `js/world/seasons.js` | What each season looks like |
| `lib/`, `fonts/`, `img/` | three.js, the font and the logo, kept in the repo |
| `js/ui/` | Health and info panel, menu, hotbar, inventory |

**New block:** add a tile and an entry in `js/world/blocks.js`.
**Landscape:** `js/world/terrain.js`. Add a new generation instead of changing one, so old saves still fit.
**New creature:** extend `Mob` in a new file, then add it to `KINDS` in `js/entities/spawner.js`.
**New furniture:** add an entry in `js/world/furniture.js`.
**New food:** add an entry in `js/world/food.js`.
**New weapon:** add an entry in `js/weapons.js`.
**New power-up:** add an entry in `js/powerups.js`.
