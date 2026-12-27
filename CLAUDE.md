# Hiwaga: The Last Moon (a Filipino folklore survival RPG)

## What we are building
A single-player, browser-based, top-down action RPG in 16-bit pixel art, set in a fantasy Philippines.
Inspirations: Zelda (exploration), Pokémon FireRed (presentation), Don't Starve (preparation, crafting).
Tone: cozy by day, mysterious and darkly whimsical in deeper areas. Cute-creepy, no gore.

Full design reference: `docs/design.md` (if present). If it conflicts with this file, ask me.

## Design pillars
1. Exploration comes first. Combat and survival support it.
2. Loop: prepare, delve, return.
3. Forgiving: death never wipes progress, and the player can never get permanently stuck.
4. Filipino folklore is gameplay, not decoration. Represent regional traditions respectfully.

## Key rules
- Encounters happen in encounter-enabled areas and switch to a separate battle scene.
- Combat is real-time: attack and dodge, with readable enemy patterns.
- Returning from battle keeps position and world state.
- No creature collecting or training.
- Food matters only inside dungeons.
- Dungeons have rooms, puzzles, secrets and objectives, not only fights.

## Tech
- Phaser 4 (the design doc says Phaser 3; 4 is the current major version), TypeScript, Vite
- Tiled for maps, localStorage for saves, no backend
- Data-driven content: enemies, items, recipes and encounter settings in data files

## First playable slice
- Village, small forest, one 5-room dungeon
- One sword plus dodge, two enemy types, one mini-boss
- One simple puzzle, one treasure chest
- Food, crafting and durability come after this slice is fun

## Starting values (to be playtested)
- Encounters: at least 80 movement steps apart, then 1% chance per step, configurable per area
- No encounter checks while standing still, in town, in dialogue or in battle
- A basic weapon that never breaks, once durability is added

## Art and assets
- 16x16 tiles, limited palette per zone, top-down 3/4 view
- **pixelcore is the main tool for creating all new art**: characters, monsters, battle arenas, props and story scenes.
  - Use the copy in `tools/pixelcore` (MIT, reviewed at commit d136d716). Start with its `SKILL.md`. Do a security review before updating it.
  - Paint in Node with `tools/pixelcore/scripts/preview.mjs` and save the pictures. Examples: `preview/monsters/arenas/bake.mjs` and `preview/monsters/hero/bake.mjs`.
  - Keep a flat 16-bit game look, not 3D. Then add life: wind, light, fog, hair and cloth that move.
  - Show new art in the preview page first. Change the main game only after I approve it.
- Placeholders, only when pixelcore art is not ready: Kenney (CC0) packs or Pixgen sprites in `assets/`
- Never use Pokémon or Zelda assets
- Record every asset's source and license in `assets/CREDITS.md`

## How to work
- Build in small milestones; the game must run at the end of each one.
- Explain important architecture decisions briefly.
- Ask before changing the design.

## First task
Do not write game code yet. Propose the folder structure, scenes and systems, and a list of
milestones that can each be tested. Wait for my approval.
