# Design decisions

Agreed on 2026-12-25. These add to `design.md`.

- **Basic enemies:** Aswang (swoops) and Tiyanak (lures, then lunges). Mini-boss: Tikbalang.
- **Where enemies appear:** only in danger areas. The village is safe by day; it can have enemies at night.
  Night encounters wait for the day/night system, after the first playable slice.
- **First fight:** one scripted encounter in the forest, so every player sees combat before the dungeon.
- **Dungeon fights:** fixed to certain rooms, not random.
- **Defeat:** the player wakes up in the village with full health. All progress is kept.
- **Encounter rate:** 1% per step after 80 steps. One step = one 16px tile.
- **Art sizes:** 16x16 tiles, 32x44 characters, 480x270 game screen. One art pixel is always one game pixel.

## Small choices made while building (easy to change)

- Greeting the Nuno ("tabi-tabi po") gives one extra heart, once. Campfires and home heal fully.
- Winning a fight heals one heart. Only random fights can be escaped. To run, hold down at the exit for about a second; dodging, attacking or getting hit resets it.
- The Tikbalang is a guardian angered by greedy visitors. It is calmed, not killed, and gives a golden hair.
- Cave puzzle: light three torches in the order shown on a mural. A mistake only puts them out.
- No stamina yet: the dodge has a short wait instead.
- Music and sounds are made by code (`src/data/music.ts`, `src/systems/instruments.ts`), not audio files.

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
- Manananggal: the concept's design in red cloth with fangs, cut at the waist. No tail and no gore. Her lower half stands apart in fights and wears the same cloth.

## Swamp (Sleeping Bakawan)

- Living roots close the path until the Tikbalang is won over.
- The White Lady is a quest character, not an enemy. She asks for the three lights of her lantern.
- Santelmo: a fire spirit shaped like a flaming skull with a stitched mouth, and the first enemy that attacks from far away. Its fire can be struck out of the air.
- Reward: the anting-anting, which blocks the first hit in every fight. The fog also clears.
- New: capiz, mud crab, Crab in Gata, and the Kampilan (a blade from Mindanao; check its details before release).
- The Manananggal must look like a woman: wide bat wings, long hair, fangs, and only half a body.

## Matching the concept image

- The concept image decides how the game looks. The hero, villagers, White Lady, Engkantada, their faces and Nuno's face, the dog and the mangroves are cut from `docs/concept.png` (`tools/concept.mjs`, `tools/concept-scenes.mjs`).
- Buildings, trees, plants, boats, the cave entrance, rock walls and small things are original drawings in `tools/art-scenery.mjs`, inspired by the concept: streaky straw, dark wood, layered leaves, and a dark outline around every part. Cropping them from the concept was rejected twice. The mangroves are the exception (`tools/concept-mangroves.mjs`): the owner likes them as they are.
- The Tikbalang, Aswang, Manananggal and Tiyanak (`tools/art-monsters.mjs`) and the other monsters (`tools/art-creatures.mjs`) are original drawings.
- In fights the hero uses their own sheets, one per weapon (`tools/art-fighter.mjs`): ready, run, two swings, dodge, hurt, win and faint. The head is the same as outside of fights. `src/systems/fightPose.ts` picks the pose and `src/entities/Fighter.ts` shows it; how the hero moves and hits is still in `BattleScene`.
- The logo (`tools/art-logo.mjs`) and the items (`tools/art-items.mjs`, `tools/make-art.mjs`) are original drawings.
- The camera follows whole pixels only, pictures sit on whole pixels, and movement runs once per drawn frame. Without this, scenery shakes while walking.
- A big tree becomes a small one where it would hide a sign, a plant to pick or a person.
- The clock is a sun by day and a moon by night. It shrinks in eighths to show how much of the day or night is left.
- Every person and NPC has the main character's build: a big head on a short body, about 2 heads tall. This includes the White Lady and the Engkantada. Only monsters may be tall or big. Taller bodies (3 and 3.5 heads) were tried and looked worse. Villagers use the hero's body with other clothes and hair; Aling Rosa has her own face from the concept's dialogue box.
- Aswang: tall and bony, with bat ears, red eyes, long claws and spikes on its back. It follows a picture the owner chose (2026-12-26); ours is a new drawing. The winged one from the concept is in git history (commit `c739d13`).
- Manananggal: a pale violet woman with long black hair, a smile that is too wide, dark bat wings and torn indigo cloth. No tail and no gore: the waist is only cloth and darkness. Her lower half stands apart in fights and wears the same cloth.
- Tiyanak: a crying baby in a white blanket, then a grey creature, just as small, with red eyes and jagged teeth. It still drags the blanket.
- The Nuno's home in the forest is a mound with a small door, drawn by us. The Duende's picture is used when he talks.
- Trees, mangroves and ground are drawn by code in the concept's colors (`tools/art-hd-*.mjs`).
- Large pictures are placed in the maps as objects of type `prop`.
- Menus: health panel, item grid and picture card follow the concept. It also shows mana and stamina bars, which are left out because the game has neither.
- Night multiplies the screen by blue, so colors stay rich instead of gray.
- **Retro rule:** a sharper double-size version was tried and removed, because it no longer felt like a 16-bit game. Detailed art is now halved and limited to a few colors (usually 28 per picture) by `retro()` in `tools/canvas.mjs`.

## The engkanto and the hidden city

- Quest after the swamp: Totoy is taken into the old balete. The player refuses the black rice, finds the real Totoy among three, and brings him home. Reward: one more heart.
- Forgiving: a wrong choice or eating the rice only wakes the player under the balete. Nothing is lost.
- No fights there, and time stands still.
- Folklore used: engkanto live in balete trees that are palaces to those who can see them, and take people to their world. Black rice that traps people comes from stories of the Dalaketnon. Food without salt is a common detail. An unseen city is best known from Biringan in Samar; ours has no real place name on purpose.
- The palace, the Engkantada and the three children are our own invention. The Dalaketnon details rest on few sources, so check them before sharing the game widely.
- Sources: Wikipedia (Engkanto, Dalaketnon, Biringan); F. Demetrio, "The Engkanto Belief: An Essay in Interpretation" (found through search summaries, not read in full).

## The large, changing forest

- Asked for by the owner: a large world like in Don't Starve, with a map that stays dark until explored, where only the village is safe, and where the places move each time.
- **Story reason:** the forest is alive and the Tikbalang makes people lose their way. After making peace with it, its golden hair marks the current goal on the map, even in unexplored land. The forest still moves.
- **When it changes:** each time the player walks out of the village (also after fainting, which ends in the village). Coming back from the cave or the hidden city keeps the same forest, so a trip is never lost.
- **How it works:** `src/systems/worldgen.ts` makes a Tiled-style map from one number (the seed). The save keeps only that number, the explored squares and the places found. So there is no `forest.tmj` any more.
- The land is 192 x 120 tiles, about 10 times the old forest. It has 12 squares, each with one kind of place: the village edge, cave, swamp, old balete, Nuno's mound, rice fields, bamboo, lake, cogon, stone circle, coconut grove and deep woods. The cave is always in the far half.
- The swamp is still made by hand (`swamp.tmj`) and is placed inside the world. It has its own fights, music and fog.
- **Never stuck:** roads join every square, and `tests/world.test.ts` checks many worlds to see that everything can be reached. Use `SEEDS=1500 npx vitest run tests/world.test.ts` for a larger check.
- The sign at the start of the forest says in which direction the cave and swamp are today.
- Chests with 8 to 20 coins are hidden in the wild. They return with every new forest.
- The village still has fights at night, as decided earlier.
- A small map is always shown under the clock, in the village and the forest. Map key: Tab. M was already used for sound.

## Dungeons with keys and shortcuts

- The Cave of Lost Paths now has 11 rooms. The five old rooms, their flags and old saves still work; the new rooms are between the moon gate and the Tikbalang.
- `src/data/dungeon.ts` describes a dungeon: rooms, doors and chests. The dungeon map and the key count come from it, so later dungeons only need new data.
- **Small keys** open any door with a small lock. The number of keys is counted from opened chests and doors, so nothing extra is saved.
- **Never stuck:** `tests/dungeon.test.ts` tries every order of using keys, levers and chests, and each one ends at the boss. Stones return to their places when the player leaves the room.
- **Levers** open shortcuts from the far side. One goes from the shrine to the entrance, so after fainting the player can go straight to the boss.
- **The endless hall** uses the Tikbalang story of travelers who walk in circles. A mural tells the right way as a riddle. After three mistakes the player wears their shirt inside out, the traditional remedy, and a light shows the way.
- **Old Aswang** (mini-boss) is a stronger, redder Aswang that leaps three times.
- The secret room gives one more heart.
- The horse shrine is our own invention for the story, not a real tradition.

## The mountain and the Kapre's tree

- Opens after Totoy comes home: the men clear the rocks on the village's north road. Old saves at that point find the road open.
- **Story:** the Kapre is not cruel. His smoke hides the last moon from the Bakunawa, but it also kills the rice of the terraces. After the fight he explains, and gives a Moon Stone. Each later dungeon guards another one.
- The mountain (`mountain.tmj`) never changes, unlike the forest. Its map starts dark and what was seen is kept in the save (`mountain`). Smoke makes it gray until the Kapre stops.
- **The giant balete** is the second dungeon: 9 rooms, climbed from the roots to the crown, with one small key, two levers, a secret room with a heart, and a rope back to the roots.
- **The woven fan** is this dungeon's tool. It blows smoke away and sends a flame from one lamp to the next in the direction the player faces (`src/systems/EmberPuzzle.ts`). It also opens a smoky corner in the first cave and one on the mountain.
- **Sigbin:** walks backwards with its head low, opens its ears as a warning, then jumps twice.
- Folklore used: the Kapre as a tall, hairy, smoking giant in a balete who is mostly harmless and can be a friend, with a belt from the stories, and fireflies that may be his embers; the Visayan Sigbin; the Bakunawa that ate six of seven moons.
- Our own invention: the Kapre guarding the moon, the Moon Stones, the fan, Apo Ines and Dalisay. The terraces are a made-up place. No real mountain people, rituals or sacred figures are shown, because we have no good sources for them.
- Sources, mostly read as search summaries: Wikipedia (Kapre, Sigbin, Bakunawa); pantheon.org (Kapre, Sigbin); USC Digital Folklore Archives (Kapre); The Aswang Project (Bakunawa).

## The sea, Shell Island and the Coral Cave

- Opens after Apo Ines: Mang Tomas lends the player his bangka at the village dock.
- **Sailing:** the player steers the boat over a fixed map (`sea.tmj`) with reefs, a wreck and a small island. There are no fights at sea. The tile `sea` looks like water, but boats and rafts can be on it.
- **Story:** Moon Stones pull the sea, as the moon does. The Siyokoy stole the Sirena's stone and plays with the tide. This boss is a thief and a bully, so not every dungeon has the same misunderstood guardian.
- **The tide** is one flag, `low-tide`, for the whole game. Map objects of type `tide` are pools (`low`: crossed at low tide) or rafts (`high`: crossed at high tide). Any `tidestone` turns it.
- **The shell horn** (budyong) is this dungeon's tool. It also opens a sand bank in the village with one more heart, and one on the island.
- **Never stuck:** `tests/tide.test.ts` walks the whole cave tile by tile, with every order of keys and tides, and checks that the boss can be reached from everywhere without fainting. The tide can only turn at a shell, and never next to a pool or raft.
- **Giant Alimango:** its shell stops every hit until it rests after its jump. **Siyokoy:** throws water, then jumps, in turns.
- Story talks are not replaced by night talks, and roads that open because of a talk open at once.
- Folklore used: the Siyokoy as a scaled, webbed merman with sharp teeth who is hostile to people, with the short tentacles some versions give him; the Sirena as a singer who can also be a guardian of the water. A mural mentions the giant crab that makes the tide, from southern stories (Tambanokano, Mandaya and Manobo), without using it as an enemy or telling its story as ours.
- Our own invention: the stolen stone, the giant shells, Lolo Isko, Maya and the island. The Alimango enemy is just a big mud crab, not a creature from a story.
- Sources, read as search summaries: Wikipedia (Siyokoy, Sirena, Philippine mythology); mythlok.com (Siyokoy); pantheon.org (Siokoy, Tambanokano); The Aswang Project (merfolk, Magindara). The Tambanokano details differ between sources, so check them before saying more about it.

## The Sunken Roots and the Old One

- Opens after the Sirena's stone: the White Lady hears someone crying under the swamp and asks the roots to open. The door is on the south island of the swamp.
- **Story:** the Old One is a crocodile older than the village. People once called it grandfather and gave it rice. Now an old spear in its back makes it angry. After the fight the player pulls the spear out, and it gives the third Moon Stone. It is not killed, and there is no blood.
- **Water levels:** three wheels set the water to LOW, MIDDLE or HIGH (flags `water-low` and `water-middle`; none means HIGH). In the maps, `pool-N` is empty when the water is lower than N, and `log-N` can be crossed only at exactly N. This is different from the coral cave, where the tide only goes up and down.
- **The rope hook** is this dungeon's tool. In line with a post, up to 8 tiles away, Space pulls the player over water or sky, but not through walls (`src/systems/HookLine.ts`). It also reaches a chest in the swamp and one on a branch of the Kapre's tree.
- **Never stuck:** `tests/tide.test.ts` now also walks this dungeon tile by tile with the hook, all water levels and every order of keys, and also after fainting.
- **Berberoka** (mini-boss): sprays water and swells when it is angry. A Mud Crab in the bag is used up at the start and gives the player a good start. Crabs can be found in the same dungeon.
- **The Old One** (boss): nothing can hit it under the water. It must come up to bite, and rests after that.
- Folklore used: crocodiles as ancestors or as animals where their spirits live, not to be harmed, with rice given to them; the Berberoka of Apayao, Abra and Ilocos Norte, who drinks a pond dry so people come for the fish, then lets the water back.
- Our own invention: the spear, the wheels, the hook, and the Berberoka's look (no source describes one). In our sources "Nono" for a crocodile is given as Maguindanaoan, and our village is a made-up place that mixes regions; check this with someone who knows before publishing.
- Weak source: the Berberoka's fear of crabs has a "citation needed" on Wikipedia. Check it before sharing the game widely.
- Sources, read as search summaries: Interaksyon (2021, with Ayala Museum material); The Philippine Star, "Crocodile story" (2002); T. Tsuji, "Crocodiles in Philippine folklore" (2021); Wikipedia and mythlok.com (Berberoka), which point to M. Ramos, "The Creatures of Philippine Lower Mythology" (1990).

## The Moon Temple, the Bakunawa and the ending

- Opens after the third Moon Stone: Aling Rosa tells the old story, and the stone circle in the forest opens a road to the ruins. It is always deep night there, and there are no random fights.
- **Moonlight:** beams start at windows, turn at mirrors and must reach every stone eye in the room (`src/systems/MoonPuzzle.ts`). In the maps, `mirror-ab` leans like / at first and like \ when solved. A puzzle starts again when the player leaves, until it is solved.
- **The moon mirror** is this dungeon's tool. It turns the old mirrors, and opens one more secret in the first cave.
- **Room of Four Gifts:** needs the fan, the horn, the hook and the mirror, one after the other.
- **Shadows:** the enemies here are dark, stronger copies of earlier ones.
- **The Bakunawa** flies too high to be hit. A gong brings it down, then all gongs are silent for a while. At half health it swallows the moon, and the whole village makes noise. This is the old custom, used as gameplay.
- **Ending:** the Bakunawa is not killed. The player gives it the three Moon Stones, so the bottom of the sea is not dark. Then come a few pictures (`StoryScene.ts`), the title, and the save continues at home.
- **Never stuck:** `tests/tide.test.ts` also walks the temple tile by tile, and `tests/moon.test.ts` checks the solution of every light puzzle.
- Folklore used: the serpent that swallows the moon, the seven moons, the noise with pots, pans and gongs, and the shout "Return our moon!". Father Tomas Ortiz wrote about bells and pans at eclipses in 1731 (found through a search summary, not read by us).
- Our own invention: the temple, the mirrors, the Moon Stones, the lonely Bakunawa and its gift. The Philippines had no such stone temple, and no real sacred figure is shown. Our Bakunawa has horns, whiskers and fins like wings, as in many modern pictures; we found no old source for its look.
- The seven moons were written down in the early 20th century (sources give 1913 to 1926), and how old that story is, is debated. The name Haliya is left out, because sources disagree about it.
- Sources, read as search summaries: Wikipedia (Bakunawa); The Aswang Project (Bakunawa, and "Bakunawa and the Seven Moons" with notes); godsandmonsters.info (Bakunawa).

## The name, the memory story and the pause menu

- **Name:** the game is Hiwaga ("mystery", "wonder"). Each story gets its own second title. This first one is *The Last Moon*. The logo is a cracked moon with spirit fires: spooky and adventurous, not cute. The Bakunawa is shown only as a shadow before the last fight, as a surprise.
- **The story:** the seven moons kept people's memories, and the Bakunawa ate six. The hero already lost to it once. Then the last moon cracked, and now it turns time back to the same morning each time the hero falls.
- **What a fall resets** (`src/systems/memory.ts`): the day, the forest, and what villagers know of the player. **What stays:** hearts, items, coins, weapons, opened doors, finished dungeons and Moon Stones. Death never wipes progress.
- **Memories come back:** each Moon Stone gives some villagers their memory back for good. A villager only talks about having forgotten if the player really saw it happen. The usual talk always follows, so the story cannot stop.
- **A story to follow:** nine chapters (`src/data/story.ts`) with a title on the screen, a journal in the bag and in the pause menu, and the goal at the top. An opening tells how it began; older saves see it once.
- **Fights:** a hit stops everything for a blink and shakes the screen. The shaking is off when the device asks for less motion.
- **Pause:** the button next to the hearts, Esc or P. It also works in fights, where everything waits. Music and sounds have their own volume, saved on the device and not in the save file.
- **Music:** each place has its own song, the boss of each place too, with quiet nature sounds under it. The village song gets one more instrument with each Moon Stone.
- **Install first:** on a phone, the browser shows how to install the game instead of starting it (`src/systems/install.ts`). Only where installing is not possible is there a small link to play anyway. Try it on the dev server with `?gate`.
- Folklore used: *mutya*, a pearl or precious stone, also a charm stone, close to the *anting-anting* tradition. Our own invention: a mutya that keeps memories, moons that keep memories, and turning back time.
- Sources, read as search summaries: G. Odal-Devora on *mutya* (paper and the Sambali blog), The Aswang Project (anting-anting), Wikipedia (Agimat), mythlok.com (Mutya ng Saging).

## Phones and publishing

- **Touch controls** (`src/systems/touch.ts`, buttons in `index.html`): stick, A (talk, attack), B (dodge), BAG and MAP. They appear on touch screens, and hide when a key is pressed. In dialogue and menus they step aside, and the player taps the game itself.
- `InputController` reads keys and touch together, so scenes do not know which one is used. Texts name the buttons instead of the keys on a phone.
- **Publishing:** `npm run deploy` tests, builds and pushes only the built files to the `gh-pages` branch, which GitHub Pages shows at https://victorinojohnmark.github.io/folklore-rpg/. It needs committed changes. Pushing `main` alone does not update the site.
- Saves stay in each browser, so a phone and a computer have separate saves.
- **Installing:** the game is a PWA (a website that can be installed like an app). `public/manifest.webmanifest` describes it, `tools/art-icon.mjs` draws the icon, and the build fills in `tools/sw.js`, which saves every file on the device for offline play. After a new version is published, the first start downloads it and the next start uses it.
- **Speed:** a forest has about 3,400 pictures. `showNear` in `src/systems/scenery.ts` keeps only those near the screen in the scene, which made a frame about five times lighter. New scenery drawn in `addScenery` gets this for free; objects added elsewhere do not.

## Plan for a bigger game

Solo only. Each step must be playable: (1) the changing forest, then a bigger cave with keys, locked doors, shortcuts and a dungeon map (done); (2) mountain, rice terraces and the Kapre's balete tree (done); (3) coast, boat and the Siyokoy's Coral Cave (done); (4) a swamp dungeon with a giant crocodile (done); (5) old ruins, the Bakunawa and the ending (done).

## Wind and the cave hill (2026-12-26)

- Trees, palms, flowers and grass move slowly in the wind (`src/systems/wind.ts`). When the game loads, it makes 12 bent copies of each plant, moved by whole pixels only, so it stays pixel art. Trunks stay still. The mangrove picture is the same; only its leaves move.
- The wind goes from left to right, so plants do not all move at the same time. Only plants near the screen are changed, so phones stay fast.
- The cave in the forest is inside a drawn hill (`cave-hill`). The black "top of a wall" tile is only for the inside of caves. The coast's cliff has grass and trees on top.

## Blacksmith and night market (2026-12-26)

- **Mang Berting, the panday**, works south of the village plaza. Each weapon has three steps: Sharpen (faster), Temper (+1 damage), Lengthen (reach). They cost coins and materials, and never wear off, also not when the moon turns back. He also repairs all weapons for coins. The workbench at home still repairs with materials.
- **The night market** is in the Hidden City, where it is always evening, so nobody waits for the night. Ambo the Duwende sells three charms; only one is worn at a time. Lira the Weaver sells two bigger bags (8 and 10 slots) and the Firefly Map, which shows normal rooms and chests of dungeons but never secret rooms. They sell no food: eating in the city is dangerous.
- Rules are in `src/data/charms.ts` and `src/systems/gear.ts`.
- Folklore: *kabal* (skin that blades cannot cut), *tagaliwas* (shots miss) and *tagabulag* (not being seen) are real kinds of *anting-anting*. Our own invention: what they do in the game, and the market itself. We found no source for a night market of the engkanto.
- Sources, read as search summaries: Wikipedia (Agimat); stuartxchange.com (Anting-Anting); The Aswang Project (Panday).

## Sound on phones (2026-12-26)

- The music crackled on a phone while walking. Browsers prepare only about 0.006 seconds of sound by default, and a busy phone misses that. Phones now prepare 0.06 seconds, work at 24000 Hz, and use a shorter echo. That is a quarter to half of the work, at nearly the same loudness. Computers keep the full quality.

## Updates (2026-12-26)

- The service worker downloads a new version while the old one runs. The title screen then shows "New version ready!", and a tap starts it. It only shows on the title, so it never interrupts someone who is playing. The game looks for updates when the title opens and when the player comes back to the app.

## Village repairs and the kalesa (2026-12-26)

- The board next to the store lists four things to fix, for coins only: road lamps (40), garden (90), kalesa (150) and fiesta flags (300). Each one changes how the village looks. Prices and texts are in `src/data/repairs.ts`.
- Repairs stay when the moon turns back, like all progress. Fixing everything gives one more heart.
- Lamps keep night monsters out of the village. The garden gives enough for one sinigang after each trip.
- The kalesa is the fast travel. It only goes to places the story already took the player to, so exploring still comes first. The way home is a whistle at a campfire outside, never from inside a dungeon. A ride to the forest starts a new trip, so the forest changes as usual.
- On the map, objects of type `repair` have two pictures: `name-old` before and `name` after.

## Promises: side quests for the same morning (2026-12-26)

- A promise is a small trouble that the player can solve because they know how the morning goes. All steps and texts are in `src/data/promises.ts`: who, which hours, what it needs, and the reward.
- Nothing can be missed. When the hour is wrong, the next morning is the same. Steps stay done when the moon turns back.
- The story always comes first: a villager with story news says that before a promise.
- A yellow "!" shows who needs the player right now. The Promises page in the pause menu and the bag says what to do next.
- "Hold the mutya" at home repeats the morning by choice, after the first fall. It does the same as falling, so nobody has to lose a fight for a promise.

## Burrows: small caves in the forest (2026-12-26)

- Four burrows (lungga) of one room each. Each belongs to one kind of land (bamboo, cogon, palms, deep woods), so it moves when the forest changes. The list is in `src/data/burrows.ts`.
- One idea for each: push stones, win a fight, clear smoke with the fan, find a false wall. The smoky one needs the fan from the giant tree, so there is a reason to come back.
- Each hides one star iron, found only once. Mang Berting uses it for a fourth step, Awaken. There are four weapons and four pieces, so nothing can be wasted.
- Wild honey grows back after every trip and is not sold in the store. It makes honey kalamay, the strongest food.
- If the bag is full, star iron goes to the storage at home, so it can never be lost.
- The village board has a rumor that says where to look.
- Map objects of type `cover` paint rock over a secret room until its gate opens.

## Baryo Ulap: the weaving village (2026-12-26)

- A second village east of Apo Ines, above the clouds. Old smoke blocks its road, so the player needs the fan from the giant tree. It is not needed for the story, and it is always safe there. The kalesa can go there after the first visit.
- **Lola Sinag** weaves three cloths from abaca and coins (`src/data/cloths.ts`): food heals more, monsters wait longer, or fights heal more. One cloth is worn at a time, together with one charm.
- Two new promises. *A Dream to Weave* needs the night, and *The Blue Omen* needs the late afternoon. A promise step can now also happen at a place, not only with a person. Map objects of type `guest` show a picture while that step is open.
- The tile sheet is full now (96 tiles). Add a row in `tools/tiles.mjs` before adding more.
- Folklore used: *binakol*, the whirlwind pattern of the Itneg and Ilocano weavers, which was said to confuse bad spirits; patterns that come to weavers in dreams, as the T'boli tell of their *t'nalak*; asking an omen bird before a journey, as with the Tagalog *tigmamanukan*.
- Our own invention: the village, its people, the other two cloths, the loom that works at night, and what the cloths do in the game. The village mixes regions, so we do not use the name of any real group or of the spirit Fu Dalu. Real binakol blankets were also used at funerals; the game does not show that.
- Our sources do not agree on which direction of the bird is lucky, so Banog's father and uncle do not agree either.
- Sources, read as search summaries: Cleveland Museum of Art and Asian Art Museum (binakol); Whitechampa (binakol); Wikipedia (T'nalak, Tigmamanukan); mythlok.com (Tigmamanukan).

## Notebook and trading between villages (2026-12-26)

- The pause menu has a **Creatures** page. A creature gets a page after the first win against it, or after meeting it if it is not an enemy. Each page has a short fighting tip and what people tell about it (`src/data/notebook.ts`). Older saves already have pages for the fixed fights they won. The pages stay when the moon turns back.
- The notebook says where stories differ between regions, and names a region only where our sources do. The texts come from the notes above and from search summaries (Wikipedia: Manananggal, Tikbalang, Tiyanak, List of Philippine mythological creatures; USC Digital Folklore Archives: the manananggal and "tabi-tabi po"). Nobody checked them with an expert.
- Banog in Baryo Ulap trades too. Each village pays more for what the other one has (`src/data/shop.ts`). A test makes sure that nothing can be bought in one village and sold for the same or more in the other.
- Menus longer than nine rows scroll. On a touch screen they get Up and Down buttons.

## Full screen on phones (2026-12-26)

- A tap makes the game full screen, and any tap brings it back after the phone was asleep (`src/systems/fullscreen.ts`). Browsers do not allow it without a tap. The FULL button turns it off, and the browser remembers that.
- The installed game has no FULL button, so there it always comes back. iPhones cannot do this in the browser, only in the installed game.

## The bamboo flute (2026-12-26)

- After the Kapre, Apo Ines makes a flute from one bamboo. It has four notes, one for each arrow (G, A, C, E, so they always fit together). F takes it out; phones have a FLUTE button and four note buttons. The rest of the game waits meanwhile.
- **Song of the Road** (Apo Ines) calls the kalesa from anywhere under the open sky. **Song of the Moon** (the White Lady, at night) turns day to night or night to day, so nobody has to wait for an hour in a promise. The day stays the same: the morning only comes back when the player falls. In dungeons, on the boat and in timeless places the songs do nothing.
- The **echo stone** in Baryo Ulap plays three melodies, each longer than the one before. A mistake only repeats the round. Behind its rocks is a chest.
- There is no timing. Notes are also colors and arrows, so everything works without sound. Learned songs are always written on the flute panel.
- Data is in `src/data/songs.ts`. A test makes sure that no song starts another one too early.
- Our own invention: the songs, the four-hole flute and the echo stone. We do not say that it is a flute of any real group.

## New look for the Sigbin (2026-12-26)

- The owner found the old one too much like a rat. It is now a hairless, pale green, bony creature with high hips, a ridge of bone on its back, red eyes and a long snout full of teeth. The owner's reference picture (a stock image) only gave the idea; the pose and the drawing are our own (`tools/art-monsters.mjs`).
- It still walks backwards with a low head, and raises its ears before it jumps. It is a little bigger, so its body for hits grew from 13 to 15.

## The Lullaby (2026-12-26)

- The first song that works in a fight. Lola Sinag and Tala remember it together (*The Crying Pines*). The fight stops while the player holds the flute, so there is still no timing.
- Every Tiyanak in the fight sleeps for 8 seconds, also one that still pretends to be a baby. A hit wakes it, but it needs a moment. It works once in each fight. Other creatures do not listen. The numbers are in `src/data/songs.ts`.
- Our own invention: the lullaby, and that a Tiyanak likes it. The stories only say that it cries like a baby.

## The Song of the Tide (2026-12-26)

- The Sirena teaches it for one capiz shell (*Ask the Sea*), after the Siyokoy is beaten and the player has the flute. It turns the tide in places by the sea, without a giant shell.
- It does not work in caves and temples. Their water puzzles were made for the shells, and the tests check them that way.
- It never works while the player stands in a pool or on a raft, so the water can never close over them.
- Two small islands south of Shell Island: the first needs low tide, the second high tide. There is no shell there, so only the song opens the chest. The player can always play it again to go back.
- Our own invention: the song, and the shell that remembers it.

## The Song of Respect (2026-12-26)

- "Tabi-tabi po" as a melody. The Nuno and Aling Rosa remember it together (*Tabi-Tabi Po*). The player needs the flute and the Nuno's blessing.
- It opens three sleeping mounds, on the mountain, in Baryo Ulap and on Shell Island: 70 coins, one heart and one star iron. They are visible from the start, and a player without the song learns that someone sleeps inside.
- In a fight, the nearest Santelmo bows and goes home, once in each fight. The player still gets the coins, because peace should not cost anything. The Lullaby can be used in the same fight.
- The greeting and the Nuno in his mound are real folklore. The sung greeting, the sleeping cousins and the Santelmo that listens are our own invention.
