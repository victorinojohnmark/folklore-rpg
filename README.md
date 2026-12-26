# Hiwaga: The Last Moon

A Filipino folklore adventure RPG that runs in the browser, in 16-bit pixel art.

**Play it here: https://victorinojohnmark.github.io/folklore-rpg/**

![Title screen](docs/screenshots/title.png)

Seven moons once kept every name, song and promise. The Bakunawa ate six of them. You stood in its way, and you fell. Now the last moon is cracked, and each time you fall, it turns back to the same morning. Nobody remembers you. Find the three Moon Stones, give people their memories back, and be ready for the night the Bakunawa returns.

| | |
|---|---|
| ![The village](docs/screenshots/village.png) | ![A fight](docs/screenshots/fight.png) |

## What is in the game

- A village, a forest that changes on every trip, a mountain, a coast and a sea to sail
- Dungeons with keys, shortcuts, tools, puzzles and secrets
- Real-time fights: read the enemy, dodge, strike
- Creatures of Filipino folklore, such as the Tikbalang, Kapre, Siyokoy, Berberoka, Manananggal and Bakunawa
- Day and night, cooking, crafting, and weapons that wear out
- A story in nine chapters. Falling never takes away your progress.

## Controls

| | Keyboard | Phone |
|---|---|---|
| Move | Arrows or WASD | Stick |
| Talk, attack | Space | A |
| Dodge | Shift | B |
| Bag | B | BAG |
| Map | Tab | MAP |
| Flute (after Apo Ines makes it) | F, then the arrow keys | FLUTE, then the arrow buttons |
| Pause, volume | Esc or P | The button next to the hearts |
| Mute | M | SOUND |

On a phone, install the game first: the page shows how. After that it also works offline.

## Tech stack

| Part | What we use |
|---|---|
| Game engine | [Phaser 4](https://phaser.io) |
| Language | [TypeScript 7](https://www.typescriptlang.org) |
| Dev server and build | [Vite 8](https://vite.dev) |
| Tests | [Vitest 5](https://vitest.dev) |
| Maps | [Tiled](https://www.mapeditor.org) map files, first made by a script |
| Art | Our own Node.js scripts that draw PNG files. Characters are based on our concept art. |
| Music and sounds | Web Audio API. All of it is made by code, with no audio files. |
| Saves | `localStorage` in the browser. There is no server and no database. |
| Phone app | PWA: a web app manifest and a service worker |
| Font | [Press Start 2P](https://fontsource.org/fonts/press-start-2p) |
| Hosting | GitHub Pages |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game for development |
| `npm test` | Runs all tests |
| `npm run build` | Checks the types and builds into `dist/` |
| `npm run art` | Draws all pictures again |
| `npm run maps` | Makes missing maps. `-- --force` makes all of them again and erases edits made in Tiled. |
| `npm run deploy` | Tests, builds and publishes the game (owner only) |

## Folders

| Folder | What is inside |
|---|---|
| `src/data/` | Content: story, dialogue, enemies, items, areas, songs |
| `src/scenes/` | The screens: title, story, exploration, battle, UI |
| `src/systems/` | Rules without graphics: saving, puzzles, encounters, sound |
| `src/entities/` | The hero, villagers and enemies |
| `tools/` | Scripts that draw the art and make the maps |
| `tests/` | Tests |
| `docs/` | The design, and why we decided things |

## Folklore and credits

The creatures come from stories told across the Philippines. We changed some things and invented others for this game. [docs/decisions.md](docs/decisions.md) says which parts are folklore, which are ours, and where we read about them. Sources and licenses of all assets are in [assets/CREDITS.md](assets/CREDITS.md).
