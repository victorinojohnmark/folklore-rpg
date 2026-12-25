# Design decisions

Agreed on 2026-12-25. These add to `design.md`.

- **Basic enemies:** Aswang (swoops) and Tiyanak (lures, then lunges). Mini-boss: Tikbalang.
- **Where enemies appear:** only in danger areas. The village is safe by day; it can have enemies at night.
  Night encounters wait for the day/night system, after the first playable slice.
- **First fight:** one scripted encounter in the forest, so every player sees combat before the dungeon.
- **Dungeon fights:** fixed to certain rooms, not random.
- **Defeat:** the player wakes up in the village with full health. All progress is kept.
- **Encounter rate:** 1% per step after 80 steps. One step = one 16px tile.
- **Art sizes:** 16x16 tiles, 24x32 characters, 480x270 game screen.

## Small choices made while building (easy to change)

- Greeting the Nuno ("tabi-tabi po") gives one extra heart, once. Campfires and home heal fully.
- Winning a fight heals one heart. Only random forest fights can be escaped.
- The Tikbalang is a guardian angered by greedy visitors. It is calmed, not killed, and gives a golden hair.
- Cave puzzle: light three torches in the order shown on a mural. A mistake only puts them out.
- No stamina yet: the dodge has a short wait instead.
- Music and sounds are placeholders made by code (`src/data/music.ts`), not audio files.
