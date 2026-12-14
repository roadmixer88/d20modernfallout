# Feat automation audit

Reviewed 118 distinct feat IDs in the working tree. **13 Applied, 9 Partial, 84 Missing, 12 Table.** The 97 records with kind `feat` in [listCampaignRules](../../packages/compendium/campaign-rules.js) contribute 11 Applied, 9 Partial, 65 Missing and 12 Table. The published classes add 19 unique bonus-only IDs via `advancement.bonusFeats` and two grant-only IDs via [classFeats](../../packages/compendium/advanced-features.js). The 60 Fallout perks in the starting/general pool are counted in the perk audit. Count each fixed grant here once as a feat even if its granting feature appears in a separate feature review. No reference-only standalone selections were added.

**Applied** means the relevant calculation runs on supported sheet data, including player-triggered actions. **Partial** means part of the effect or an acquisition path is missing. **Missing** means the mechanical benefit needs implementation even if the feat is selectable, saved or checked as a prerequisite. **Table** means the main benefit concerns scene state, permissions or another participant. Missing rows describe the expected effect. Numeric references use PDF pages from the campaign records, including the approved [campaign rulings](../fallout-ruleset.md#feats-perks-and-starting-traits).

## Findings to reproduce

- **High · Creation and advancement disagree.** Call `creationContext` then `buildCharacter` with a Human Strong Hero, scores 14/14/14/12/12/12 in STR through CHA order, Paramilitary, Extreme Effort, Alertness and Great Fortitude. With no occupation modifiers, Fortitude is +3 instead of +5. Swap to Lightning Reflexes and Iron Will and the totals are +2/+1 instead of +4/+3. With Reaver, Renown, Windfall and Wealth roll 8, Reputation and Wealth are 0 and 8 instead of +3 and 11. These isolated creation fixtures passed `featWarnings`. Advancement applies the modifiers for newly acquired copies only. Recheck existing saves for missing or manually supplied entries before applying corrections. Core pp. 85–88, 90.
- **High · Passive skill bonuses.** Run `skillTotals` for untrained Spot on the Alertness fixture above. The actual +1 is Wisdom alone, expected +3. With Guide and Acrobatic the same fixture yields Survival +3 as expected but Jump +2 instead of +4. Test starting, occupation and level-up grants, repeated specializations and skills trained later. Preserve rank prerequisites. Core pp. 78, 80, 85.
- **Medium · Specialist prerequisites and activations.** Check a Salvager with Expert Scrounger. The class-entry gate recognizes the feat, but its +5 Search bonus is absent from the activation catalog and skill totals. At Salvager 2, test it alongside the separate Scavenger modifier. Apocalypse pp. 59, 62–63. Also validate trained-only visibility with Jack of All Trades and attempts to acquire mutations after Mutation Immunity.

## Code paths

Rows reference the following reviewed paths. The comparison was by inspection of rules and sheet consumers plus the targeted calculation probes above. Individual entries were not all exercised through the browser.

- **L** — [creation](../../apps/web/src/character-creation.js), [awards](../../packages/rules/level-awards.js), [advancement totals](../../packages/rules/level-up.js), [advanced features](../../packages/rules/advanced-features.js), [mutation purchases](../../packages/rules/evolutionary.js).
- **S** — [skill availability](../../packages/compendium/skills.js), [skill totals](../../apps/web/src/skill-totals.js), [passive effects](../../packages/rules/class-effects.js), [supplement activations](../../packages/rules/supplement-activations.js).
- **C** — [Combat and quick rolls](../../apps/web/src/views/combat.jsx), [named effects](../../packages/rules/class-effects.js), [equipment profiles](../../packages/compendium/starting-equipment.js), [Defense](../../packages/rules/defense.js), [damage](../../packages/rules/damage.js). Proficiency checks require linked profiles and created heroes. Recorded legacy totals are separate.
- **E** — [armor handling](../../apps/web/src/equipment.js), [armor skill penalties](../../apps/web/src/skill-totals.js).
- **R** — [roll modifiers](../../packages/rules/special-rolls.js), [activation catalog](../../packages/rules/activations.js), [Core](../../packages/rules/core-activations.js), [Fallout](../../packages/rules/fallout-activations.js), [supplements](../../packages/rules/supplement-activations.js), [medical checks](../../packages/rules/medical-activation.js).

## General and progression-gated feats

| Feat | PDF | Status | Path | Effect or gap |
| --- | --- | --- | --- | --- |
| Acrobatic | Core 78 | Missing | S | +2 Jump and Tumble. |
| Advanced Combat Martial Arts | Core 78 | Missing | C | No unarmed critical multiplier. |
| Advanced Firearms Proficiency | Core 78 | Missing | C | No autofire penalty exemption. |
| Advanced Two-Weapon Fighting | Core 78 | Missing | C | No third off-hand roll or mixed pairing check. |
| Agile Riposte | Core 78 | Missing | C | No once-per-round reaction or shared opportunity count. |
| Aircraft Operation | Core 78 | Missing | S | No selected aircraft penalty exemption for Pilot or attacks. |
| Alertness | Core 80 | Missing | S | +2 Listen and Spot. |
| Animal Affinity | Core 80 | Missing | S | +2 Handle Animal and Ride. |
| Archaic Weapons Proficiency | Core 80 | Applied | C | Recognized profile checks proficiency on created sheets. |
| Armor Proficiency (heavy) | Core 80, 81 | Applied | E | Full armor bonus and proficiency penalties for recognized profiles. |
| Armor Proficiency (light) | Core 81 | Applied | E | Full armor bonus and proficiency penalties for recognized profiles. |
| Armor Proficiency (medium) | Core 81 | Applied | E | Full armor bonus and proficiency penalties for recognized profiles. |
| Athletic | Core 81 | Missing | S | +2 Climb and Swim. |
| Attentive | Core 81 | Missing | S | +2 Investigate and Sense Motive. |
| Blind-Fight | Core 81 | Partial | R | One custom d100 retry. Missing reduced-visibility movement adjustment. |
| Brawl | Core 81 | Missing | C | No unarmed competence bonus or replacement damage. |
| Builder | Core 81 | Applied | S | +2 to both selected Craft specialties. |
| Burst Fire | Core 81, 82 | Missing | C | No contextual attack and damage dice adjustment. |
| Cautious | Core 82 | Missing | S | +2 Demolitions and Disable Device. |
| Cleave | Core 82 | Missing | C | No triggered follow-up or round counter. |
| Combat Expertise | Core 82 | Missing | C | No capped attack trade for dodge Defense. |
| Combat Martial Arts | Core 82 | Missing | C | Unarmed damage and mode choice absent. |
| Combat Reflexes | Core 82 | Missing | C | No Dexterity-based opportunity allowance. |
| Combat Throw | Core 82 | Missing | R | +2 on qualifying opposed checks. |
| Confident | Core 82 | Missing | S | +2 Gamble, Intimidate and level checks to resist intimidation. |
| Creative | Core 82 | Missing | S | +2 to both selected Craft or Perform skills. |
| Dead Aim | Core 82, 83 | Missing | C | No pending +2 circumstance bonus. |
| Deceptive | Core 83 | Missing | S | +2 Bluff and Disguise. |
| Defensive Martial Arts | Core 83 | Missing | C | +1 melee dodge Defense. |
| Dodge | Core 83 | Missing | C | +1 dodge Defense against designated opponent. |
| Double Tap | Core 83 | Missing | C | No attack penalty plus additional damage die. |
| Drive-By Attack | Core 83 | Missing | C | No moving-vehicle penalty exemption. |
| Educated | Core 83 | Missing | S | +2 to both selected Knowledge specialties. |
| Elusive Target | Core 83 | Table | C | Changes opposing checks based on engagement and opponent feats. |
| Endurance | Core 83 | Missing | R | Missing situational +4 checks and saves, plus rest exception. |
| Exotic Firearms Proficiency | Core 83 | Missing | C | Group selection has no specialized proficiency resolver on rolls. |
| Exotic Melee Weapon Proficiency | Core 83, 84 | Missing | C | Specialization has no per-item proficiency resolver on rolls. |
| Expert Scrounger | Apocalypse 59 | Missing | S | +5 Search while scavenging missing. Salvager’s distinct Scavenger scales separately. |
| Far Shot | Core 84 | Missing | C | No range-increment adjustment. |
| Focused | Core 84 | Missing | S | +2 Balance and Concentration. |
| Force Stop | Core 84 | Table | R | Opposed vehicle maneuver and resulting movement require scene state. |
| Frightful Presence | Core 84, 85 | Missing | R | No save DC, duration or immunity tracking. |
| Gearhead | Core 85 | Missing | S | +2 Computer Use and Repair. |
| Great Cleave | Core 85 | Missing | C | No unlimited upgrade to Cleave. |
| Great Fortitude | Core 85 | Partial | L | +2 Fortitude on level-up only. Absent at creation. |
| Guide | Core 85 | Applied | S | +2 Navigate and Survival. |
| Heroic Surge | Core 85 | Missing | R | No level-based daily pool or once-per-round lock. |
| Improved Brawl | Core 85 | Missing | C | No improved unarmed bonus or replacement damage. |
| Improved Bull Rush | Core 85 | Table | C | Opportunity exception depends on the defender. |
| Improved Combat Martial Arts | Core 85 | Missing | C | No expanded unarmed critical range. |
| Improved Combat Throw | Core 85 | Missing | C | No reactive trip or opportunity accounting. |
| Improved Damage Threshold | Core 85 | Missing | C | No current Constitution threshold with stacking +3. |
| Improved Disarm | Core 85 | Table | C | Reaction and counter-attempt permissions depend on opponent. |
| Improved Feint | Core 85 | Missing | S | Missing +2 Bluff on a feint. Action timing stays at table. |
| Improved Initiative | Core 86 | Applied | L | +4 initiative at creation and advancement. |
| Improved Knockout Punch | Core 86 | Missing | C | Missing automatic triple critical on qualifying first hit. |
| Improved Trip | Core 86 | Table | C | Follow-up permission depends on confirmed trip and opponent. |
| Improved Two-Weapon Fighting | Core 86 | Missing | C | No second off-hand roll or campaign penalty adjustment (CORE-21). |
| Iron Will | Core 86 | Partial | L | +2 Will on level-up only. Absent at creation. |
| Knockout Punch | Core 86 | Missing | C | Missing automatic critical on qualifying first hit. |
| Lightning Reflexes | Core 86 | Partial | L | +2 Reflex on level-up only. Absent at creation. |
| Low Profile | Core 86 | Partial | L | −3 Reputation on level-up only. Absent at creation. |
| Medical Expert | Core 86 | Missing | S | +2 Craft (pharmaceutical) and Treat Injury. |
| Meticulous | Core 86 | Missing | S | +2 Forgery and Search. |
| Mobility | Core 87 | Missing | C | +4 dodge Defense for qualifying movement. |
| Nimble | Core 87 | Missing | S | +2 Escape Artist and Sleight of Hand. |
| Personal Firearms Proficiency | Core 87 | Applied | C | Recognized profile checks proficiency on created sheets. |
| Point Blank Shot | Core 87 | Missing | C | +1 attack and damage in qualifying range. |
| Power Attack | Core 87 | Missing | C | No BAB-capped melee trade between attack and damage. |
| Precise Shot | Core 87 | Missing | C | No engaged-target penalty exemption. |
| Quick Draw | Core 87 | Table | C | Action timing and draw permission. |
| Quick Reload | Core 87 | Table | C | Action timing depends on item state. |
| Renown | Core 87 | Partial | L | +3 Reputation on level-up only. Absent at creation. |
| Run | Core 87 | Missing | S | Missing +2 long jump and running speed multipliers. |
| Shot on the Run | Core 87 | Table | C | Movement split and opportunity permissions. |
| Simple Weapons Proficiency | Core 87 | Applied | C | Recognized profile checks proficiency on created sheets. |
| Skip Shot | Core 87, 88 | Missing | C | No adjusted attack and damage dice for declared action. |
| Spring Attack | Core 88 | Table | C | Movement and opportunity permissions depend on load and opponent. |
| Stealthy | Core 88 | Missing | S | +2 Hide and Move Silently. |
| Strafe | Core 88 | Table | C | Area shape requires encounter positions. |
| Streetfighting | Core 88 | Missing | C | No once-per-round additional damage die. |
| Studious | Core 88 | Missing | S | +2 Decipher Script and Research. |
| Sunder | Core 88 | Missing | C | Missing held-object bonus and object damage multiplier. |
| Surface Vehicle Operation | Core 88, 89 | Missing | S | No selected vehicle penalty exemption for Drive or attacks. |
| Surgery | Core 89 | Applied | R | Surgical check removes the untrained feat penalty. |
| Toughness | Core 89 | Applied | L | +3 HP per selection at creation and advancement. |
| Track | Core 89 | Missing | S | No ordinary tracking speed modifiers. Class-only fast tracking exists. |
| Trustworthy | Core 89 | Missing | S | +2 Diplomacy and Gather Information. |
| Two-Weapon Fighting | Core 89 | Missing | C | No paired attack sequence or per-hand modifiers. |
| Unbalance Opponent | Core 89, 90 | Table | C | Changes designated opponent’s positive Strength contribution. |
| Vehicle Dodge | Core 90 | Missing | C | No source-specific dodge bonus for occupants. |
| Vehicle Expert | Core 90 | Missing | S | +2 Drive and Pilot, including Transporter grant. |
| Weapon Finesse | Core 90 | Missing | C | No option to substitute Dexterity on qualifying attacks. |
| Weapon Focus | Core 90 | Partial | C | +1 on matching named attacks. Generic Grapple and unarmed choices lack that lookup. |
| Whirlwind Attack | Core 90 | Table | C | Attack count and reach depend on encounter positions. |
| Wild Talent | Core 363 | Partial | L | Power choice recorded on unlock. Missing three-use daily counter and power resolution. |
| Windfall | Core 90 | Partial | L | Level-up grants Wealth and Profession. Absent at creation for eligible origins. |

## Class bonus feats outside the general list

| Feat | PDF | Status | Path | Effect or gap |
| --- | --- | --- | --- | --- |
| Action Boost | Future 12 | Applied | R | d8 action-point boost dice. Distinct from Daredevil's extra spend. |
| Craft Cybernetics | Future 13 | Missing | R | No paired crafting checks or time tracking. |
| Cybernetic Surgery | Future 13 | Missing | R | No installation check and duration. Class skill modifiers alone do not resolve it. |
| Cybertaker | Future 13 | Missing | L | No cumulative safe attachment capacity. |
| Exotic Weapon Proficiency (Energy Weapons) | Fallout 26, 37 | Applied | C | Recognized profile checks the shared named proficiency (FALLOUT-37). |
| Fight with Anything | Apocalypse 59 | Missing | C | No improvised-item exemption. |
| Jack of All Trades | Future 13 | Missing | S | Trained-only skill availability ignores feat. |
| Mastercrafter | Future 13 | Missing | L | Engineer reserve recognizes ownership. No upgrade cost, time or XP settlement. |
| Mounted Combat | Apocalypse 59 | Missing | R | No once-per-round Ride comparison against attack result. |
| Mutation Damage Boost | Apocalypse 59 | Missing | R | Choice recorded. Missing daily uses, declaration on attempt and extra die on hit. |
| Mutation Immunity | Apocalypse 59 | Missing | L | Selection checks existing mutations. No ongoing ban on new mutations or drawbacks. |
| Nerve Pinch | Future 14 | Missing | R | No conditional save and duration resolution. |
| Oathbound | Future 14 | Missing | R | Allegiance choice recorded. No shared-allegiance aid bonus or other-target attack bonus. |
| Rad Soaker | Apocalypse 59 | Missing | R | No exposure severity adjustment or overlap handling. |
| Salvage | Future 14 | Missing | R | No Search-to-Wealth settlement or per-object lock. |
| Sense Mutation | Apocalypse 59, 60 | Missing | R | No opposed margin bands or failed-attempt cooldown. |
| Shrewd Bargainer | Apocalypse 60 | Missing | S | No optional Intelligence contribution to barter Diplomacy. |
| Thrifty Mechanic | Apocalypse 60 | Missing | R | Missing Intelligence discount and one-part minimum. |
| Ultra Immune System | Future 16 | Missing | R | No conditional +2 Fortitude or drain conversion. |

## Class grants outside both lists

| Feat | PDF | Status | Path | Effect or gap |
| --- | --- | --- | --- | --- |
| Sidekick | Past 20, 35–36 | Missing | L | Grant recorded. Missing leader score and follower level cap. |
| Urban Tracking | Future 16, 34–35 | Missing | S | Grant recorded. Missing urban tracking checks and time calculation. |
