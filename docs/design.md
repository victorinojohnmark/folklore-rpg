Filipino Folklore Survival RPG

Game Concept & Development Handoff

Working Title: TBD
Genre: Top-down Action RPG / Adventure / Light Survival
Platform: Browser (initial prototype)
Game Mode: Single-player
Visual Style: 16-bit pixel art
Primary Inspiration: The Legend of Zelda, Pokémon FireRed, Don't Starve
Setting: A fantasy interpretation of the Philippines, inspired by Filipino folklore, landscapes, food, and culture.

---

1. THE GAME VISION

High Concept

A single-player, top-down action RPG where players take the role of an adventurer exploring a fictional world inspired by Filipino folklore.

The player travels through Filipino-inspired villages, rice fields, bamboo forests, mangroves, mountains, caves, and mysterious dungeons. Along the way, they gather resources, craft equipment, cook Filipino dishes, encounter folklore creatures, discover hidden places, solve puzzles, and conquer dangerous dungeons.

The game combines:

- The exploration and adventure of Zelda.
- The nostalgic top-down presentation of Pokémon FireRed.
- The preparation, gathering, crafting, and survival elements of Don't Starve.
- Filipino folklore as the central identity of the world.

The intended experience is a world that feels warm, familiar, and inviting during the day, but mysterious, eerie, and occasionally dangerous when exploring deeper areas.

The most important idea: Filipino folklore should be part of the actual gameplay, not just the theme or decoration.

It should influence the creatures, environments, materials, recipes, NPCs, quests, puzzles, and world-building.

The Player Fantasy

The player is an adventurer.

They are not a creature collector, a village manager, or simply a dungeon fighter.

They should feel like someone discovering an unfamiliar world, preparing for dangerous expeditions, uncovering secrets, and gradually becoming capable of exploring places that were once too dangerous.

The adventure should be rewarding even when the player is not fighting.

---

2. CORE DESIGN PILLARS

2.1 Explore, Discover, and Conquer

Exploration is one of the primary gameplay experiences.

The player should always have reasons to investigate the world:

- Hidden paths and secret areas.
- Resource gathering.
- Treasure chests.
- Abandoned structures.
- NPC encounters.
- Environmental storytelling.
- Hidden dungeon entrances.
- Puzzles and shortcuts.
- Rare folklore encounters.

Combat should complement exploration, not replace it.

2.2 Prepare, Delve, Return

Every dungeon expedition should involve preparation.

The player considers:

- Which weapon and equipment to bring.
- Whether their equipment needs repair.
- How much food to prepare.
- Which materials or tools may be useful.
- How deep they can reasonably explore.

The player explores, fights, solves puzzles, gathers loot, and eventually returns to town to repair, sell, craft, and prepare again.

2.3 Forgiving, Not Punishing

The game should provide meaningful consequences without becoming frustrating.

Death should not wipe the player's overall progress.

Equipment wear, food consumption, and expedition costs can make decisions meaningful, but players should always have a way to recover and continue.

2.4 Filipino Folklore Is the World

Folklore should shape the world.

Examples:

- A Tikbalang watching travelers from the forest.
- A Nuno sa Punso that reacts to how the player treats its mound.
- A Kapre inhabiting an enormous tree.
- A Diwata offering rare recipes in exchange for offerings.
- An Anting-anting providing special abilities or protection.
- Strange creatures appearing in deep caves or at night.

Folklore creatures can be enemies, neutral characters, quest-givers, or mysterious encounters.

Research regional variations and represent cultural beliefs respectfully. Avoid treating every regional tradition as interchangeable.

---

3. WORLD AND SETTING

Overall World Structure

Use a hub-and-spoke world layout.

A central barrio serves as the player's main safe hub. Different environments branch outward from it, with more dangerous areas generally containing better resources, stronger enemies, and more valuable discoveries.

3.1 Central Town / Barrio

The player's home base.

Atmosphere:

- Warm and welcoming.
- Bright colors.
- Friendly NPCs.
- Relaxing music.
- Traditional Filipino architecture.

Features:

- Player home.
- General store.
- Blacksmith or repair shop.
- Cooking area.
- Crafting workbench.
- NPC quest-givers.
- Storage.
- Resting area.
- Shops and trading.

Visual references:

- Bahay kubo.
- Capiz windows.
- Bamboo fences.
- Wooden bridges.
- Coconut and banana trees.
- Market stalls.
- Wells and community spaces.

3.2 Forest and Rice Fields

Atmosphere:

- Green and vibrant.
- Peaceful but watchful.
- Open exploration areas.
- Hidden paths and resource spots.

Possible features:

- Rice paddies.
- Bamboo groves.
- Small rivers.
- Wooden bridges.
- Abandoned huts.
- Nuno sa Punso mounds.
- Duwende encounters.
- Tikbalang sightings.

3.3 Swamp and Mangroves

Atmosphere:

- Eerie.
- Foggy.
- Dark blue-green palette.
- Mysterious glowing lights.

Possible features:

- Mangrove roots.
- Shallow water.
- Wooden walkways.
- Hidden paths.
- Sunken ruins.
- Strange creatures.
- Rare crafting materials.

3.4 Caves and Dungeons

Atmosphere:

- Dark.
- Tense.
- Mysterious.
- Torchlight and shadows.

Possible features:

- Connected rooms.
- Hidden chambers.
- Treasure rooms.
- Traps.
- Puzzle doors.
- Locked passages.
- Underground rivers.
- Mini-boss encounters.
- Rare materials.

3.5 Future Areas

Potential expansion areas:

- Spirit-shrine mountain.
- Remote villages.
- Ancient ruins.
- Volcanic regions.
- Sky realm or kingdom in the clouds.

These are future possibilities, not initial prototype requirements.

---

4. EXPLORATION GAMEPLAY

Exploration should be continuous and enjoyable.

The player moves through the overworld in a top-down perspective, discovering locations and interacting with the environment.

Possible activities:

- Walking through forests and fields.
- Gathering bamboo, coconut, herbs, ore, and other resources.
- Opening chests.
- Finding hidden entrances.
- Talking to NPCs.
- Discovering shrines.
- Investigating strange objects.
- Finding shortcuts.
- Encountering folklore creatures.

Exploration and Combat Are Separate Experiences

One important gameplay decision:

Random encounters should work similarly to classic Pokémon games, but the actual combat should be real-time action combat.

When the player explores certain encounter-enabled areas, a random enemy encounter may trigger.

The game then transitions into a separate battle arena.

The player fights the enemy in real time and, after the encounter, returns to the exploration scene.

This allows us to have:

- A relaxed exploration experience.
- Controlled encounter frequency.
- Distinct battle environments.
- Different enemy behaviors and combat mechanics.
- A clear separation between overworld exploration and combat.

However, not every enemy interaction needs to be random. Special enemies, scripted encounters, bosses, and dungeon events can use their own triggers.

Random Encounter Design

Random encounters should not happen too frequently.

The intended experience is exploration-first, not constant fighting.

Possible initial tuning values:

- Approximately 5% encounter chance per eligible movement step.
- Minimum of 12 movement steps between encounters.
- Approximately 8 seconds of grace time after returning from battle.
- No encounter checks while standing still, inside town, during dialogue, or while already in combat.

These numbers are starting suggestions for playtesting, not final balancing rules.

Encounter rates should be configurable by area.

---

5. COMBAT SYSTEM

Combat Direction

Real-time, Zelda-style action combat.

Combat should be responsive, readable, and relatively simple to understand.

Possible initial mechanics:

- Basic weapon attack.
- Dodge or roll.
- Stamina consumption.
- Enemy attack patterns.
- Health and damage.
- Weapon differences.

Possible starting weapons:

- Sword.
- Bow.
- Staff.

Each weapon should have a distinct feel and purpose.

Enemy Behavior

Each enemy should have recognizable behavior.

Examples:

- Fast enemy that charges the player.
- Ranged enemy that attacks from a distance.
- Tanky enemy that absorbs damage.
- Enemy that creates environmental hazards.
- Enemy that attacks only under certain conditions.

The player should learn enemy patterns instead of simply exchanging damage.

Special Encounters

Not all encounters should feel identical.

Possible encounter types:

- Normal enemy encounters.
- Stronger enemy encounters.
- Ambushes.
- Scripted folklore encounters.
- Mini-boss fights.
- Dungeon boss fights.

Bosses should have more elaborate mechanics, telegraphed attacks, and potentially multiple phases.

Important: The player does not collect, train, or evolve creatures. Folklore creatures are part of the world as enemies, NPCs, or special encounters.

---

6. DUNGEON DESIGN

Dungeons Are Places to Explore, Not Just Battle Arenas

This is a critical design principle.

Dungeons should be complete adventure locations.

Combat is only one part of the dungeon experience.

A dungeon should encourage the player to:

- Explore interconnected rooms.
- Find hidden treasure.
- Solve environmental puzzles.
- Unlock doors.
- Discover shortcuts.
- Avoid or overcome traps.
- Find keys and special items.
- Collect rare materials.
- Discover secret chambers.
- Complete objectives.
- Defeat a mini-boss or boss.

Dungeon Structure

Dungeons can be built using interconnected rooms.

A dungeon may contain:

- Entrance room.
- Exploration rooms.
- Enemy rooms.
- Puzzle rooms.
- Treasure rooms.
- Locked rooms.
- Secret rooms.
- Rest or camp locations.
- Mini-boss room.
- Final objective room.

The layout can be hand-crafted initially. Procedural generation may be explored later if it improves replayability.

Dungeon Progression

The player should gradually unlock more of a dungeon through exploration.

Examples:

- Finding keys.
- Activating mechanisms.
- Solving puzzles.
- Unlocking doors.
- Finding shortcuts back to previous rooms.
- Discovering hidden passages.

Fast travel and dungeon shortcuts can unlock as progression rewards.

Dungeon Rewards

Dungeons should provide meaningful rewards:

- Equipment.
- Crafting materials.
- Recipes.
- Anting-anting.
- Rare loot.
- Quest items.
- Lore discoveries.
- Access to new locations.

A dungeon should feel rewarding even after the player becomes stronger.

---

7. SURVIVAL, FOOD, AND REST

Food Is Primarily for Dungeons

A specific design decision:

Food is only required inside dungeons.

The player should not need to constantly manage hunger while walking around the overworld.

Food becomes an expedition resource.

Before entering a dungeon, the player decides how much food to bring and how long they can stay.

Possible food effects:

- Restore HP.
- Restore stamina.
- Increase attack.
- Increase defense.
- Provide temporary resistance.
- Provide special buffs.

Running out of food could gradually reduce HP rather than causing immediate failure. This is a proposed mechanic.

There should always be a way to obtain basic food so players cannot become permanently stuck.

Resting

Possible rest locations:

- Inns.
- Player home.
- Camps in the overworld.
- Limited camp locations inside dungeons.

Resting can recover HP and stamina.

Exact resting rules remain open for balancing.

---

8. GATHERING AND CRAFTING

Gathering and crafting are important progression systems.

Materials

Materials come from:

1. The overworld.
2. Dungeon exploration.
3. Monster drops.
4. Shops and NPC trades.
5. Quests and special discoveries.

Possible materials:

- Bamboo.
- Abaca.
- Coconut.
- Capiz.
- Rattan.
- Wood.
- Stone.
- Ore.
- Herbs.
- Monster parts.
- Rare crystals.

Use approximately 10–15 materials for the initial prototype, then expand as needed.

Material Tiers

Possible progression:

- Basic: wood and stone.
- Intermediate: iron and stronger natural materials.
- Advanced: crystals and rare dungeon materials.
- Special: folklore-related or legendary materials.

Crafting Stations

- Basic hand crafting.
- Workbench for equipment.
- Cooking pot or campfire for food.

Station upgrades can become progression rewards and money sinks.

Recipes

Start with a small selection of recipes.

Unlock additional recipes through:

- Dungeon discoveries.
- Recipe scrolls.
- Shops.
- NPC rewards.
- Crafting progression.

Crafted gear should generally be better than ordinary purchased equipment so crafting remains worthwhile.

Filipino Food

Food should contribute to both gameplay and cultural identity.

Possible dishes:

- Adobo.
- Sinigang.
- Pandesal.
- Kakanin.
- Other regional Filipino dishes.

Each dish can provide a different combination of recovery and buffs.

Experimentation with ingredients can be explored later.

Inventory

Use a limited inventory to encourage meaningful choices.

Provide free storage at the player's home or in town.

---

9. EQUIPMENT DURABILITY AND REPAIR

Equipment should have a lifespan.

The player must maintain their gear to keep it effective during dungeon expeditions.

Possible rules:

- Equipment durability decreases through use.
- Broken items become unusable but are not deleted.
- Repair costs scale with equipment tier.
- Basic items may be repairable using a repair kit.
- Better equipment requires a repair shop.
- Show clear durability indicators.
- Warn players when equipment is in poor condition before entering a dungeon.

Initial balancing target: equipment lasts approximately 2–3 dungeon runs.

This is a proposed target and should be tested.

Repairing equipment is one of the main economic sinks.

---

10. ECONOMY

The economy should support the exploration and preparation loop.

Money Sources

- Selling dungeon loot.
- Selling gathered materials.
- Monster drops.
- Quests.
- Special discoveries.

Money Sinks

- Equipment repairs.
- Food.
- Crafting materials.
- Station upgrades.
- Future house upgrades.
- Cosmetics.

Dynamic Shop Prices

A possible future system:

Different towns pay different prices for different materials.

Shop prices may fluctuate over in-game days. Selling too much of one item may temporarily lower its price.

This encourages players to explore different settlements and understand the economy.

Economy Balancing

A proposed target is for a successful dungeon run to earn approximately 1.5 times its repair and food costs.

Avoid crafting or trading loops that generate unlimited free money.

---

11. CHARACTER PROGRESSION

Possible player stats:

- HP.
- Attack.
- Defense.
- Stamina.
- Optional Luck.

For the first prototype, focus on:

- HP.
- Attack.
- Defense.

Character levels can provide small automatic stat increases.

Equipment should remain the primary source of power progression.

Experience

Experience can depend on the player's level compared to the dungeon's recommended level.

A high-level player farming easy enemies should receive reduced XP.

However, earlier areas should remain useful by offering rare materials, recipes, or other rewards.

Skill Progression

Potential future skill progression:

- Crafting.
- Cooking.
- Repair.

Skills may improve through repeated use.

---

12. STORY AND LORE

The story should be light and optional.

The world and its discoveries should matter more than a heavily scripted main plot.

Possible Story Hook

A town's supplies are failing because dangerous creatures are emerging from nearby dungeons.

Each dungeon holds part of the answer.

The player gradually discovers why the dungeons are appearing and what connects the folklore creatures to the changes happening in the world.

This is an initial story proposal, not a finalized narrative.

Folklore-Inspired Mechanics

Tabi-tabi po

Certain places may require the player to show respect before passing.

A respectful interaction may grant a blessing.

Ignoring the warning may cause a temporary curse or debuff.

The consequence should be meaningful but not instantly fatal.

Diwata / Engkanto

Mysterious NPCs who may trade rare recipes or items in exchange for offerings.

Anting-anting

Craftable or collectible amulets that provide special stats or abilities.

These mechanics should be developed with cultural research and care.

---

13. FOLKLORE BESTIARY

Initial creature ideas:

Creature| Possible Role
Tikbalang| Fast charging forest enemy or mini-boss
Kapre| Tanky tree giant with smoke attacks
Manananggal| Night or deep-dungeon enemy
Aswang| Night and deep-dungeon enemy
Tiyanak| Small but dangerous enemy
Duwende| Neutral NPC or conditional encounter
Nuno sa Punso| Neutral NPC, blessing or curse interaction
Diwata| Mysterious NPC or quest-giver
Bakunawa| Potential final boss

These are starter concepts. Creature behavior, appearance, and lore should be researched before implementation.

The bestiary should have variety in behavior, not just different sprites and health values.

---

14. ART DIRECTION

Visual Identity

Classic 16-bit top-down pixel art.

Primary references:

- Pokémon FireRed.
- The Legend of Zelda: A Link to the Past.
- Don't Starve for the cute-but-creepy atmosphere.

Perspective

Top-down, slightly 3/4 view.

Characters

- Chibi proportions.
- Large heads.
- Simple, readable faces.
- Distinct silhouettes.
- Expressive animations.

Environment

Use 16x16 or 32x32 tiles.

Suggested palette:

- Bright and saturated colors in the village.
- Natural greens in forests and rice fields.
- Muted blue-green tones in swamps.
- Darker palettes in caves and dungeons.
- Strong contrast and lighting in spooky environments.

Filipino Visual Identity

Use recognizable Filipino-inspired details:

- Bahay kubo.
- Capiz windows.
- Bamboo fences.
- Rice terraces.
- Coconut trees.
- Banana trees.
- Traditional weaving patterns.
- Wooden bridges.
- Local market stalls.
- Rural village details.

Creature Art

Creatures should be original designs inspired by Filipino folklore.

They should feel cute-creepy rather than gory.

Do not use Pokémon or Zelda artwork, sprites, or other copyrighted assets.

---

15. MUSIC AND SOUND DIRECTION

Overall Musical Identity

Filipino folk-inspired fantasy + cozy 16-bit RPG nostalgia + darkly whimsical folklore.

The soundtrack should help distinguish each environment.

Use Filipino traditional instrument inspirations thoughtfully. Instruments from different Philippine musical traditions should not be treated as interchangeable.

Potential musical palette:

- Bamboo flute.
- Kutiyapi-inspired plucked strings.
- Kubing-inspired textures.
- Gangsa or gong-inspired percussion where appropriate.
- Kulintang-inspired accents where appropriate.
- Wooden and bamboo percussion.
- Subtle atmospheric synthesizers.

The music should be instrumental and suitable for looping as background music.

Environment Themes

Barrio / Village

Warm, cozy, welcoming.

A recurring village theme using plucked strings, bamboo flute, and gentle percussion.

Working title: "A Warm Day in the Barrio"

Forest / Rice Fields

Curious, peaceful, exploratory, but slightly mysterious.

Working title: "Whispers in the Palayan"

Swamp / Mangroves

Dark, hypnotic, eerie.

Working title: "The Eyes Beneath the Bakawan"

Night Overworld

Dreamy, lonely, slightly unsettling.

Working title: "Bantay ng Buwan"

Caves / Dungeons

Ancient, tense, mysterious.

Working title: "Sa Ilalim ng Lupa"

Sky Realm

Airy, uplifting, ethereal.

Working title: "Sa Kaharian ng Ulap"

Encounter Transition

A short musical sting signaling a creature encounter.

Working title: "May Nakatingin"

Standard Battle

Energetic, rhythmic, adventurous.

Working title: "Laban ng mga Di-Kilala"

Mini-Boss

More intense, forceful, and ominous.

Working title: "Anino ng Tikbalang"

Music Motif

Create a small recurring musical motif that can appear in different arrangements throughout the game.

The village theme can establish the motif. Other regions can reinterpret it using different instruments, tempo, and mood.

Ambient sounds such as insects, water, wind, and forest sounds can be separate from the music.

---

16. TECHNICAL DIRECTION

Initial Platform

Browser-based game.

The immediate goal is to validate the game concept without committing to a full native game engine or a large production pipeline.

Suggested Technology Stack

- Phaser 3 — 2D game framework.
- TypeScript — game logic and type safety.
- Vite — development server and build tooling.
- Tiled — tilemap and room design.
- localStorage — initial local save system.

These are the preferred starting technologies, not an irreversible decision.

Godot remains a viable alternative later, but Phaser is a practical choice for a browser-first prototype that can be shared easily with testers.

Suggested Scene Architecture

Possible scenes:

- BootScene.
- PreloadScene.
- MainMenuScene.
- ExplorationScene.
- BattleScene.
- UIScene.

Possible supporting systems:

- PlayerController.
- EncounterManager.
- CombatManager.
- InventoryManager.
- CraftingManager.
- DungeonManager.
- SaveManager.
- AudioManager.
- GameState.

Exploration and Battle Transition

The game should preserve the exploration state when an encounter starts.

Possible flow:

1. Player explores an encounter-enabled area.
2. EncounterManager determines whether an encounter should occur.
3. The game records the player's exploration position and relevant world state.
4. BattleScene starts.
5. The player fights the enemy in real time.
6. Battle resolves as victory, escape, or defeat.
7. BattleScene ends.
8. ExplorationScene resumes with the correct world state.

Avoid resetting the player's exploration position or dungeon progress after combat.

Development Assets

Use placeholder or free assets during early validation.

Potential sources:

- Kenney.nl.
- itch.io asset packs.
- Original placeholder sprites and tiles.

Replace placeholder assets with original art as the project matures.

---

17. INITIAL PROTOTYPE SCOPE

Do not attempt to build the entire game immediately.

The first goal is to validate whether the core gameplay loop is fun.

Prototype Content

World

- One central village.
- One forest / rice field exploration zone.
- One dungeon.

Player

- Basic movement.
- Health.
- Basic attack.
- One weapon.
- Basic interaction.

Exploration

- Gathering.
- Interactable objects.
- NPC interaction.
- Chests.
- Hidden or discoverable paths.

Encounters

- Random encounters in the forest.
- Two or three enemy types.
- Separate battle arena.
- Real-time combat.
- Victory and return to exploration.

Dungeon

- Multiple connected rooms.
- At least one simple puzzle.
- Treasure.
- Enemy encounters.
- One mini-boss.
- Dungeon progression through an objective, key, or mechanism.

Survival and Crafting

- Basic inventory.
- A few materials.
- Basic crafting.
- Food preparation.
- Food consumption inside the dungeon.
- Equipment durability.
- Repair mechanic.

Presentation

- Pixel-art visual direction.
- Basic UI.
- Village and forest music.
- Encounter transition sound.
- Battle music.

Prototype Success Criteria

The prototype should answer these questions:

1. Is exploring the world enjoyable?
2. Does random encounter frequency feel relaxed rather than annoying?
3. Is the transition into real-time combat satisfying?
4. Does combat feel responsive?
5. Are dungeons interesting even when the player is not fighting?
6. Does preparing food and equipment create meaningful decisions?
7. Does returning to town feel rewarding?
8. Does Filipino folklore give the world a distinct identity?

A good first milestone is a fun 10–15 minute playable session.

---

18. DEVELOPMENT ROADMAP

Phase 1 — Core Foundation

- Set up Phaser 3, TypeScript, and Vite.
- Implement scene management.
- Implement player movement.
- Create a basic tilemap.
- Implement camera and collision.
- Add basic interaction.
- Create a small playable village.

Phase 2 — Exploration

- Create the forest area.
- Add gathering.
- Add chests and interactable objects.
- Add NPC interaction.
- Add simple inventory.
- Add area transitions.

Phase 3 — Combat

- Implement EncounterManager.
- Add configurable random encounters.
- Implement BattleScene.
- Add player attacks and enemy behaviors.
- Add victory, escape, and defeat handling.
- Preserve exploration state.

Phase 4 — Dungeon

- Build a multi-room dungeon.
- Add room transitions.
- Add keys and locked doors.
- Add puzzles and treasure.
- Add traps and shortcuts.
- Add a mini-boss.

Phase 5 — Survival and Crafting

- Add materials and recipes.
- Add cooking.
- Add dungeon-only food requirements.
- Add equipment durability.
- Add repair.
- Add economy basics.

Phase 6 — Polish and Validation

- Improve pixel-art presentation.
- Add music and sound effects.
- Improve UI and feedback.
- Balance encounter rates.
- Test the full preparation-to-dungeon loop.
- Share the prototype with players and collect feedback.

---

19. VALIDATION PLAN

The goal is to validate the gameplay before investing heavily in content and production.

Possible validation activities:

1. Share mockup screens showing the village, forest, dungeon, and crafting menu.
2. Share the concept with Filipino gaming communities and indie game communities.
3. Paper-test the core loop: recipes, inventory, food, durability, and dungeon costs.
4. Ask players of similar games what they dislike about exploration, survival, and dungeon systems.
5. Test whether a 10–15 minute session feels enjoyable.
6. Observe whether players naturally understand the preparation and return loop.

---

20. OPEN DESIGN QUESTIONS

These decisions still need exploration and playtesting:

- Final game title.
- Main story and world lore.
- Exact day/night system.
- Exact resting and recovery rules.
- Final encounter frequency and encounter rules.
- Combat stamina and dodge balancing.
- Weapon progression.
- Dungeon generation versus hand-crafted layouts.
- Number of regions and towns.
- Which folklore creatures to prioritize.
- Regional folklore research and cultural consultation.
- Long-term progression and endgame.

Do not assume every proposed mechanic is final.

---

21. IMPORTANT CREATIVE DIRECTION

The game must not become a generic RPG with Filipino names pasted onto it.

Its Filipino identity should be visible and playable throughout the experience.

The player should feel:

- The warmth of a Filipino barrio.
- The familiarity of local food and rural environments.
- The mystery of folklore creatures.
- The excitement of discovering hidden places.
- The tension of entering an unfamiliar dungeon.
- The satisfaction of preparing, surviving, and returning home.

At the same time, the game should remain accessible to players who are unfamiliar with Filipino folklore.

The tone should be cozy, adventurous, mysterious, and darkly whimsical.

The game should prioritize exploration and discovery, with combat and survival systems supporting the adventure rather than overwhelming it.

---

22. INSTRUCTIONS FOR THE AI DEVELOPMENT ASSISTANT

You are helping develop this game from concept to playable browser prototype.

Treat this document as the current consolidated design reference.

When assisting with development:

1. Preserve the core vision and design pillars.
2. Do not turn the game into a creature-collecting RPG or a combat-only dungeon crawler.
3. Keep exploration as a primary gameplay activity.
4. Keep random encounters relatively relaxed and configurable.
5. Keep combat real-time, even though encounters happen in a separate battle scene.
6. Treat dungeons as explorable locations with puzzles, secrets, rooms, and objectives.
7. Keep survival systems meaningful but forgiving.
8. Prioritize a small, playable prototype over a large collection of unfinished systems.
9. Use modular, maintainable TypeScript and Phaser architecture.
10. Avoid unnecessary backend infrastructure during initial validation.
11. Keep game content data-driven where practical, especially enemies, items, recipes, and encounter configuration.
12. Do not introduce major design changes without explaining the trade-offs and getting agreement.

First Task

Before implementing anything, review this concept and propose:

- A clear MVP feature breakdown.
- A practical Phaser 3 + TypeScript project architecture.
- A recommended scene and system structure.
- A suggested folder structure.
- A development sequence with testable milestones.
- The minimum content needed for the first playable 10–15 minute experience.

Do not start by implementing every system at once.

Build incrementally, keep the game playable at every milestone, and explain important architectural decisions.

The ultimate goal is to build a small but genuinely fun adventure first, then expand the world.