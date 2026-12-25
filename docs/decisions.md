# Design decisions

Agreed on 2026-12-25. These add to `design.md`.

- **Basic enemies:** Aswang (swoops) and Tiyanak (lures, then lunges). Mini-boss: Tikbalang.
- **Where enemies appear:** only in danger areas. The village is safe by day; it can have enemies at night.
  Night encounters wait for the day/night system, after the first playable slice.
- **First fight:** one scripted encounter in the forest, so every player sees combat before the dungeon.
- **Dungeon fights:** fixed to certain rooms, not random.
- **Defeat:** the player wakes up in the village with full health. All progress is kept.
- **Encounter rate:** 1% per step after 80 steps. One step = one 16px tile.
- **Art sizes:** tiles count as 16x16 and the screen as 480x270, but every picture has twice the detail (32x32 tiles, 64x88 characters, 960x540 screen). `src/ui/view.ts` hides this from the other code.

## Small choices made while building (easy to change)

- Greeting the Nuno ("tabi-tabi po") gives one extra heart, once. Campfires and home heal fully.
- Winning a fight heals one heart. Only random forest fights can be escaped.
- The Tikbalang is a guardian angered by greedy visitors. It is calmed, not killed, and gives a golden hair.
- Cave puzzle: light three torches in the order shown on a mural. A mistake only puts them out.
- No stamina yet: the dodge has a short wait instead.
- Music and sounds are placeholders made by code (`src/data/music.ts`), not audio files.

## Food, gear and money

- Food is only eaten in the cave. There is no hunger damage. Aling Nena gives free pandesal to a player who has none.
- The campfire inside the cave heals once per trip, so food matters. Other campfires always heal.
- Plants and ore grow back when the player returns to the village.
- Bag: 6 slots, 5 of an item per slot. Home storage has no limit, and cooking and crafting can use it.
- Weapons lose durability only when they hit. Broken ones are kept and can be repaired. The Old Sword never breaks.
- Shop: selling pays half the buying price.
- Saves are in the browser (localStorage). No database.

## Day and night

- A full day is 8 minutes. Night is from 7PM to 5AM. Time stops in the cave, in menus and in fights.
- The village has random fights only at night. The forest has harder ones at night.
- Resting at home at night skips to 6AM. Fainting at night also wakes the player in the morning.
- Manananggal: a night enemy. Her lower half stands in the arena, and striking it makes her panic for 2 seconds.

## Swamp (Sleeping Bakawan)

- Living roots close the path until the Tikbalang is won over.
- The White Lady is a quest character, not an enemy. She asks for the three lights of her lantern.
- Santelmo: a fire spirit, and the first enemy that attacks from far away. Its fire can be struck out of the air.
- Reward: the anting-anting, which blocks the first hit in every fight. The fog also clears.
- New: capiz, mud crab, Crab in Gata, and the Kampilan (a blade from Mindanao; check its details before release).
- The Manananggal must look like a woman: wide bat wings, long hair, fangs, and only half a body.

## Matching the concept image

- The hero, White Lady, Tikbalang, dog and cave entrance are cut from `docs/concept.png`. Villagers use the hero's body with other colors, hair and clothes.
- The Aswang and Manananggal are our own designs: a human-like Aswang with long hair and claws, and a half-bodied Manananggal with wide wings.
- Trees, huts, plants and ground are drawn by code in the concept's style (`tools/art-hd-*.mjs`).
