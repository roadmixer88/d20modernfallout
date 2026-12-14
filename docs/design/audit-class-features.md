# Advanced class feature audit

Reviewed all 46 advanced classes in [the published catalog](../../packages/compendium/campaign-rules.js). The 338 non-bonus-feat awards yield 291 class and feature rows when repeated references to the same rule within one class are grouped. Each row lists every affected level. Fallout publishes separate level records, including upgrades. Peacekeeper inherits the Vault Security Officer table under the campaign adaptation on Fallout PDF p. 43. Bonus feat slots are covered by [the feat audit](audit-feats.md). The six basic class schedules are covered by [the talent audit](audit-talents.md).

**153 Applied, 39 Partial, 79 Missing, 20 Table.** Applied covers an implemented character-side benefit including a declared activation. Partial means a specific component is missing. Missing means the sheet does not resolve the mechanical effect. Table covers positioning, NPCs or narrative permissions without an independent sheet calculation. For a feature granting a feat, the grant and the feat’s own behavior are separate checks.

## Evidence map

- Enumerated every level of the published progression tables using [featureIds](../../packages/compendium/advanced-features.js) and the Fallout [level row mapping](../../packages/rules/fallout-features.js). Checked the remaining levels for bonus feat slots. Repeated linked awards appear on one row even when the player makes separate choices.
- Traced [class grants](../../packages/rules/advanced-features.js), [mutation exchanges](../../packages/rules/evolutionary.js), [training](../../packages/rules/level-training.js), [promotion totals](../../packages/rules/level-up.js), and [talent substitutions](../../packages/rules/talent-preview.js). Ruins Explorer Evasion counts for prerequisites per FUTURE-93. The combat damage workflow is a separate gap.
- Compared [skill and named attack modifiers](../../packages/rules/class-effects.js), [Combat](../../apps/web/src/views/combat.jsx), [armor](../../apps/web/src/equipment.js), [Defense](../../packages/rules/defense.js), [damage](../../packages/rules/damage.js), [recovery](../../packages/rules/medical-activation.js), and [roll history adjustments](../../packages/rules/special-rolls.js).
- Checked the [Core](../../packages/rules/core-activations.js), [Fallout](../../packages/rules/fallout-activations.js) and [supplement](../../packages/rules/supplement-activations.js) activation lists against [shared resolution](../../packages/rules/activations.js). When an entry is marked Missing, its text can still appear in Progression. Status reflects the implemented path, not an exhaustive playtest of every combination.

## Expedition Explorer

*D20 Modern - Past.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Track | 35 | Applied | Level-up grants the named feat. See the feat audit for its downstream effects. |
| 1 | Sweep | 35, 36 | Applied | Activated Spot bonus. Player declares direction and encounter start. |
| 2 | Trailblazing | 35 | Missing | Turn a Survival result into a travel-time adjustment for the party. |
| 3 | Endurance | 36 | Applied | Level-up grants the named feat. See the feat audit for its downstream effects. |
| 3, 6, 9 | Bonus Language | 36 | Applied | Each award adds the chosen language. |
| 5 | Uncanny Dodge | 36 | Partial | Grants the appropriate talent tier. Defense lacks flat-footed and flanking context. |
| 7 | Skill Mastery | 36 | Applied | Stores chosen skills and shows their take-10 totals. |
| 10 | Sidekick | 36 | Applied | Level-up grants the named feat. See the feat audit for its downstream effects. |

## Ruins Explorer

*D20 Future.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Explorer Lore | 25 | Applied | Intelligence, class level, history ranks and take 10 supported. |
| 1 | Survivalist | 25 | Applied | Level-up grants the named feat. See the feat audit for its downstream effects. |
| 2 | Resolve | 25 | Applied | Activate the morale save bonus against fear or intimidation. |
| 2 | Skilled Searcher | 25 | Applied | Activated Search bonus. |
| 4, 7, 10 | Trap Sense | 25 | Applied | Activated Defense and Reflex scale with level. |
| 5, 10 | Extra Step | 25, 26 | Applied | AP cost scales to free. Player moves the token. |
| 8 | Explorer’s Evasion | 26 | Partial | Counts toward Evasion prerequisites. No save-to-damage reduction for qualifying Reflex effects. |

## Soldier

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Weapon Focus | 166 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 2 | Weapon Specialization | 166 | Applied | Selected specialization adjusts matching damage. Greater replaces the lower bonus. |
| 4 | Tactical Aid | 167 | Applied | Activated attack or Defense aid with recipient and round tracking. |
| 5 | Improved Critical | 167 | Missing | No adjusted threat range on sheet rolls. |
| 7 | Improved Reaction | 167 | Applied | Initiative increases on promotion. |
| 8 | Greater Weapon Specialization | 167 | Applied | Selected specialization adjusts matching damage. Greater replaces the lower bonus. |
| 10 | Critical Strike | 167 | Missing | No automatic threat confirmation. |

## Martial Artist

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Living Weapon | 168 | Missing | No class-scaled unarmed damage profile on Combat. |
| 2 | Flying Kick | 168 | Partial | Bonus works on damage rolls. Missing dedicated unarmed hit and damage path, so broader rolls can receive it. |
| 4 | Living Weapon 1d8 | 168 | Missing | No class-scaled unarmed damage profile on Combat. |
| 5 | Iron Fist (one attack) | 169 | Partial | Bonus works on damage rolls. Missing dedicated unarmed hit and damage path, so broader rolls can receive it. |
| 7 | Flurry of Blows | 169 | Partial | Applies attack penalty. Extra attack and qualifying attack sequence remain manual. |
| 8 | Living Weapon 1d10 | 168 | Missing | No class-scaled unarmed damage profile on Combat. |
| 10 | Iron Fist (all attacks) | 169 | Partial | Bonus works on damage rolls. Missing dedicated unarmed hit and damage path, so broader rolls can receive it. |

## Gunslinger

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Close Combat Shot | 170 | Table | Opportunity and positioning ruling. |
| 2 | Weapon Focus | 170 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 4 | Defensive Position | 170 | Applied | Activated cover bonuses to Defense and Reflex. |
| 5 | Lightning Shot | 170 | Partial | Applies attack penalty. Extra attack and qualifying attack sequence remain manual. |
| 7 | Sharp-Shooting | 170 | Missing | Target cover adjustment absent. |
| 8 | Greater Weapon Focus | 170 | Applied | Greater bonus on the matching attack. |
| 10 | Bullseye | 170 | Partial | Spends AP and rolls extra damage dice. Focus and hit eligibility left to player, next ranged damage can use another profile. |

## Infiltrator

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Sweep | 172 | Applied | Activated Spot bonus. Player declares direction and encounter start. |
| 2 | Improvised Implements | 172 | Missing | No missing-tool or improvised penalty waiver in contextual checks. |
| 4 | Improved Evasion | 172 | Partial | Counts toward Evasion prerequisites. No save-to-damage reduction for qualifying Reflex effects. |
| 5 | Skill Mastery | 172 | Applied | Stores chosen skills and shows their take-10 totals. |
| 7 | Improvised Weapon Damage | 172 | Missing | No improvised damage size adjustment. |
| 8 | Improved Sweep | 172 | Partial | Spot bonus works. Threat comparison needs opponent data. |
| 10 | Without a Trace | 172 | Table | Changes opponents’ detection difficulties. |

## Daredevil

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Fearless | 173 | Applied | Activated Will modifier against fear. |
| 2 | Nip-Up | 173 | Table | Movement or turn permissions are adjudicated during play. |
| 4 | Action Boost | 174 | Applied | Higher shared AP spending cap at level 4. |
| 5, 8 | Adrenaline Rush | 174 | Applied | Rolls temporary scores, duration and subsequent fatigue. |
| 7 | Delay Damage | 174 | Missing | No pending hit queue, daily use or delayed application. |
| 10 | Damage Threshold | 174 | Missing | Missing massive damage threshold increase and stacking with feat. |

## Bodyguard

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Harm’s Way | 175 | Missing | No protected ally selection or once-per-round redirection marker. Hit remains external. |
| 2, 8 | Combat Sense | 175 | Applied | Activated bonus scales with level. Player changes target manually. |
| 4 | Sudden Action | 175 | Applied | Adjusts current initiative within class limit and tracks daily use. |
| 5 | Improved Charge | 175 | Table | Movement or turn permissions are adjudicated during play. |
| 7 | Defensive Strike | 175 | Applied | Activated next attack modifier. |
| 10 | Blanket Protection | 175, 176 | Applied | AP cost and timed Defense for local allies. |

## Field Scientist

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Smart Defense | 177 | Partial | Base Intelligence bonus included on promotion. Temporary INT and loss of Dexterity to Defense need context. |
| 2 | Scientific Improvisation | 177 | Applied | Craft DC, AP and item-use clock handled. Item itself is tracked at the table. |
| 4 | Skill Mastery | 177 | Applied | Stores chosen skills and shows their take-10 totals. |
| 5 | Minor Breakthrough | 177 | Applied | Wealth on promotion and contextual Reputation activations. |
| 7 | Smart Survival | 177 | Applied | AP cost and next hit reduction. |
| 8 | Smart Weapon | 177 | Partial | Stores choice. Attacks never substitute INT from this feature. |
| 10 | Major Breakthrough | 178 | Applied | Wealth on promotion and contextual Reputation activations. |

## Field Medic

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1, 5, 8 | Medical Specialist | 182 | Applied | Scaling Treat Injury competence bonus. |
| 2 | Expert Healer | 182 | Applied | Adds medic level to supported kit and surgery healing. |
| 4 | Medical Mastery | 182 | Applied | Take-10 totals and treatment actions. |
| 7 | Minor Medical Miracle | 182 | Applied | Treat Injury, Fortitude, resulting HP and failed-attempt lock. Player confirms elapsed time. |
| 10 | Medical Miracle | 182 | Applied | Treat Injury, Fortitude, resulting HP and failed-attempt lock. Player confirms elapsed time. |

## Investigator

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Profile | 183, 184 | Partial | Activated follow-up bonus. Two preliminary checks and suspect association not linked. |
| 2, 5, 8 | Contact | 184 | Partial | Contact choice recorded. Missing weekly availability and payment tracking. |
| 4 | Nonlethal Force | 184 | Missing | No nonlethal attack mode or penalty waiver. |
| 7 | Discern Lie | 184 | Missing | No dedicated Sense Motive resolution against the supplied DC. |
| 10 | Sixth Sense | 184 | Missing | Missing additional AP die on the six qualifying skills. |

## Personality

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Unlimited Access | 185 | Applied | Activated entry bonus to Bluff or Diplomacy. |
| 2, 7 | Bonus Class Skill | 185 | Applied | Selection affects future class skill training. |
| 4, 8 | Royalty | 186 | Applied | Wealth credited at each applicable promotion. |
| 5 | Winning Smile | 186 | Missing | No Will DC or friendship duration tracking. NPC attitude remains external. |
| 10 | Compelling Performance | 186 | Missing | No dedicated activation for applicable checks, costs, targets or duration. NPC responses stay external. |

## Negotiator

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Conceal Motive | 187 | Applied | Activated opposed Bluff bonus. |
| 2 | React First | 187 | Table | Movement or turn permissions are adjudicated during play. |
| 4 | Talk Down One Opponent | 187, 188 | Missing | No dedicated activation for applicable checks, costs, targets or duration. NPC responses stay external. |
| 5 | No Sweat | 188 | Applied | Adds an extra die to the AP pool. |
| 7 | Talk Down Several Opponents | 188 | Missing | No dedicated activation for applicable checks, costs, targets or duration. NPC responses stay external. |
| 8 | Sow Distrust | 188 | Missing | No dedicated activation for applicable checks, costs, targets or duration. NPC responses stay external. |
| 10 | Talk Down All Opponents | 188 | Missing | No dedicated activation for applicable checks, costs, targets or duration. NPC responses stay external. |

## Techie

*D20 Modern - Core Rulebook.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1, 7 | Jury-Rig | 179 | Applied | Temporary Repair modifier scales by class level. |
| 2 | Extreme Machine | 179 | Missing | No AP, project check or improvement timer. |
| 4 | Build Robot | 179, 180 | Missing | No companion record, chosen skill or build process. |
| 5, 8, 10 | Mastercraft | 180 | Partial | Specialty and grade recorded. Time, purchase DC, XP and item changes remain manual. |

## Knight

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Weapons Training | 23 | Applied | Grants training or proficiency. See the feat and perk audits for play effects. |
| 2 | Technical Training | 23 | Applied | Repair competence added. |
| 4 | Weapon Specialization | 23 | Applied | Selected specialization adjusts matching damage. Greater replaces the lower bonus. |
| 5 | Skill Specialization | 23 | Applied | Competence applied to selected skill. |

## Paladin

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Exotic Weapon (energy) | 24, 25 | Applied | Grants training or proficiency. See the feat and perk audits for play effects. |
| 2 | Weapon Focus | 24, 25 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 4 | Command Aura | 24, 25 | Partial | Local aura, AP options and Knight bonus work. All selected Knights assumed retainers. |
| 5 | Power Armor Feat | 24, 25 | Applied | Grants training or proficiency. See the feat and perk audits for play effects. |
| 7 | Gain Command | 24, 25 | Table | Fixed followers described. GM supplies NPCs and manages their actions. |
| 8 | Weapon Specialization | 24, 25 | Applied | Selected specialization adjusts matching damage. Greater replaces the lower bonus. |
| 10 | Gain Command | 24, 25 | Table | Fixed followers described. GM supplies NPCs and manages their actions. |

## Scribe

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Repair Bonus | 25, 26 | Applied | Temporary Repair activation at the current tier. |
| 2 | Modify Item | 25, 26 | Missing | Missing upgrade project costs, check and completion tracking. |
| 4 | Skill Mastery | 25, 26 | Applied | Stores chosen skills and shows their take-10 totals. |
| 5 | Construct | 25, 26 | Missing | No production budget or tool-kit multiplier. |
| 7 | Repair Bonus | 25, 26 | Applied | Temporary Repair activation at the current tier. |
| 8 | Competence | 25, 26 | Applied | AP and calculated technology bonus on relevant checks. |
| 10 | Construct | 25, 26 | Missing | No production budget or tool-kit multiplier. |

## Overseer

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Persuasive Argument | 27 | Applied | AP and class-scaled next social skill bonus. |
| 2 | Combine Efforts | 27 | Missing | No directed take-10 or take-20 option. |
| 4 | Organize Efforts | 27 | Missing | No helper check or improved aid amount. |
| 5 | Master Administrator | 27 | Missing | No resource or Barter adjustments with listed exceptions. |
| 7 | Improve Efforts | 27 | Missing | No directed take-10 or take-20 option. |
| 8 | Organize Efforts | 27 | Missing | No helper check or improved aid amount. |
| 10 | Master Administrator | 27 | Missing | No resource or Barter adjustments with listed exceptions. |

## Vault Security Officer

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Weapon Focus | 28 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 2 | Garner Trust | 28 | Applied | Both skills receive the class-level adjustment. |
| 4 | Coordinate Efforts | 28 | Missing | No directed take-10 or take-20 option. |
| 5 | Weapon Focus | 28 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 7 | Aura of Authority | 28 | Applied | Spends AP and rolls duration and applicable target count. NPCs external. |
| 8 | Command | 28 | Partial | Follower level arrangements recorded. No linked roster or replacement tracking. |
| 10 | Aura of Authority | 28 | Applied | Spends AP and rolls duration and applicable target count. NPCs external. |

## Old Ass Ghoul

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Remember | 29, 30 | Applied | AP and level bonus to selected skill. |
| 2 | Connections | 29, 30 | Applied | Three skill bonuses included. |
| 4 | Dirty Fighter | 29, 30 | Missing | No disease saves or timed ability damage. |
| 5 | Familiar Face | 29, 30 | Applied | Charisma check resolved. GM handles reactions. |
| 7 | Barterer | 29, 30 | Applied | Barter competence included. |
| 8 | Trickster | 29, 30 | Applied | Fixed and selected skills receive competence. |
| 10 | Instant Recall | 29, 30 | Applied | AP deducted. Recalled information comes from table. |

## Glowing One

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Ignore Radiation | 30, 31 | Missing | Damage entry has no radiation severity exemption distinct from buildup. |
| 2 | Increased Healing | 30, 31 | Missing | No radiation healing rate or corresponding chem adjustment. |
| 4 | Ignore Radiation | 30, 31 | Missing | Damage entry has no radiation severity exemption distinct from buildup. |
| 5 | Increased Damage | 30, 31 | Missing | Missing class multiplier on melee and unarmed damage. |
| 7 | Increased Healing | 30, 31 | Missing | No radiation healing rate or corresponding chem adjustment. |
| 8 | Gain DR | 30, 31 | Applied | DR 4 applied in damage calculation. |
| 10 | Ignore Massive Damage | 30, 31 | Missing | No massive damage immunity handling. |

## Scourge of the Wastes

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Weapon Focus | 31, 32 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 2 | Aura of Fear | 31, 32 | Missing | No AP charge, local penalties or duration. GM handles behavior. |
| 4 | Ambush | 31, 32 | Applied | Activated attack and damage for one round. |
| 5 | Weapon Focus | 31, 32 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 7 | Weapon Bracing | 31, 32 | Missing | No class-specific contextual attack penalty override. |
| 8 | Increase Defense | 31, 32 | Applied | Rank-based combat Defense and AP cost. |
| 10 | Scourge | 31, 32 | Missing | No qualifying follow-up attack or trigger tracking. |

## Commander

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Tactical Bonus | 32, 33 | Partial | Positive durations supported. At Commander 1 the duration rounds to zero and the control is disabled. |
| 2 | Gain Command | 32, 33 | Table | Fixed followers described. GM supplies NPCs and manages their actions. |
| 4 | Weapon Focus | 32, 33 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 5 | Gain Command | 32, 33 | Partial | Follower level arrangements recorded. No linked roster or replacement tracking. |
| 7 | Weapon Spec. | 32, 33 | Applied | Selected specialization adjusts matching damage. Greater replaces the lower bonus. |
| 8 | Tactical Bonus | 32, 33 | Applied | Attack or Defense assistance with level-based rounds and recipients. |
| 10 | Gain Command | 32, 33 | Partial | Follower level arrangements recorded. No linked roster or replacement tracking. |

## Cult of Tech

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Exotic Weapon (energy) | 34, 35 | Applied | Energy proficiency granted. |
| 2 | Bless Machine | 34, 35 | Partial | One named attack works for positive durations. Other equipment and split bonuses are manual. |
| 4 | Inspire One | 34, 35 | Applied | Skill bonus, recipient cap roll when needed and rank-based duration. |
| 5 | Tech Fear | 34, 35 | Applied | Knowledge check, target count and rounds rolled. |
| 7 | Inspire Many | 34, 35 | Applied | Skill bonus, recipient cap roll when needed and rank-based duration. |
| 8 | Tech Fear | 34, 35 | Applied | Knowledge check, target count and rounds rolled. |
| 10 | Inspire Masses | 34, 35 | Applied | Skill bonus, recipient cap roll when needed and rank-based duration. |

## Warlord

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Weapon Focus | 35, 36 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 2 | Retinue | 35, 36 | Table | Fixed followers described. GM supplies NPCs and manages their actions. |
| 4 | Marshall Troops | 35, 36 | Applied | Scaled recipient caps and timed rolls, saves and speed. |
| 5 | Retinue | 35, 36 | Partial | Follower level arrangements recorded. No linked roster or replacement tracking. |
| 7 | Marshall Force | 35, 36 | Applied | Scaled recipient caps and timed rolls, saves and speed. |
| 8 | Retinue | 35, 36 | Partial | Follower level arrangements recorded. No linked roster or replacement tracking. |
| 10 | Marshall Army | 35, 36 | Applied | Scaled recipient caps and timed rolls, saves and speed. |

## Master Tech

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Bless Machine | 36, 37 | Partial | Level 1 rounds down to zero. At positive durations one attack profile works, other equipment remains manual. |
| 2 | Inspired by Tech | 36, 37 | Applied | Skill bonus, recipient cap roll when needed and rank-based duration. |
| 4 | Inspired by Tech | 36, 37 | Applied | Skill bonus, recipient cap roll when needed and rank-based duration. |
| 5 | Skill Mastery | 36, 37 | Applied | Stores chosen skills and shows their take-10 totals. |
| 7 | Bless Machine | 36, 37 | Partial | One named attack works for positive durations. Other equipment and split bonuses are manual. |
| 8 | Creation | 36, 37 | Missing | No production budget or tool-kit multiplier. |
| 10 | Creation | 36, 37 | Missing | No production budget or tool-kit multiplier. |

## Raider Ringleader

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Violence Through Fear | 37, 38 | Applied | Combat modifiers use Intimidate ranks. |
| 2 | Protection Through Fear | 37, 38 | Applied | Combat modifiers use Intimidate ranks. |
| 4 | Gain Command | 37, 38 | Table | Fixed followers described. GM supplies NPCs and manages their actions. |
| 5 | Rule Through Fear | 37, 38 | Applied | Timed ally bonuses at current tier. |
| 7 | Gain Command | 37, 38 | Partial | Follower level arrangements recorded. No linked roster or replacement tracking. |
| 8 | Rule Through Fear | 37, 38 | Applied | Timed ally bonuses at current tier. |
| 10 | Hellspawn | 37, 38 | Missing | No qualifying follow-up attack or trigger tracking. |

## Shaman

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Natural Knowledge | 38, 39 | Table | Player identifies plants and water with GM information. |
| 2 | Herbal Expert | 38, 39 | Applied | Next qualifying herbal skill bonus. |
| 4 | Inspire | 38, 39 | Applied | Scaled recipient cap, duration and morale bonuses. |
| 5 | Herbal Master | 38, 39 | Applied | Powder cost, extra healing and patient limit. Player declares prior success. |
| 7 | Inspire | 38, 39 | Applied | Scaled recipient cap, duration and morale bonuses. |
| 8 | Spirit Healing | 38, 39 | Applied | Rank-based healing and named poison cure with separate limits. |
| 10 | Miracle | 38, 39 | Applied | Weekly AP-powered skill bonus. |

## Chieftain

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Guided by Ancestors | 39, 40 | Partial | Wisdom skills get +1. Feat and talent evaluations lack the effective Wisdom increase. |
| 2 | Persuasive Argument | 39, 40 | Applied | AP and class-scaled next social skill bonus. |
| 4 | Leadership | 39, 40 | Missing | No directed take-10 or take-20 option. |
| 5 | Body Guards | 39, 40 | Table | Fixed followers described. GM supplies NPCs and manages their actions. |
| 7 | Leadership | 39, 40 | Missing | No directed take-10 or take-20 option. |
| 8 | Body Guards | 39, 40 | Partial | Follower level arrangements recorded. No linked roster or replacement tracking. |
| 10 | Ancestral Heritage | 39, 40 | Applied | AP and stun duration. Player declares opponent HD. |

## Hunter/Warrior

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Weapon Specialization | 40, 41, 42 | Applied | Selected specialization adjusts matching damage. Greater replaces the lower bonus. |
| 2 | Natural Knowledge | 40, 41, 42 | Table | Player identifies plants and water with GM information. |
| 4 | War Cry/Hunting Call | 40, 41, 42 | Applied | Separate Survival and combat modes with applicable limits. |
| 5 | Set Trap | 40, 41, 42 | Missing | No triggered damage roll or multi-target resolution. |
| 7 | War Cry/Hunting Call | 40, 41, 42 | Applied | Separate Survival and combat modes with applicable limits. |
| 8 | Set Ambush | 40, 41, 42 | Missing | No triggered damage roll or multi-target resolution. |
| 10 | Warrior’s Heart | 40, 41, 42 | Missing | Missing immunity and armor-dependent attack bonus. |

## Wanderer

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Weapon Focus | 42, 43 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 2 | Natural Knowledge | 42, 43 | Table | Player identifies plants and water with GM information. |
| 4 | Useful Information | 42, 43 | Applied | Intelligence skill bonuses included. |
| 5 | Survivalist | 42, 43 | Partial | Survival increases. Extra scavenged consumables not calculated. |

## Den Mother

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Healing Saliva | 43, 44 | Applied | Healing and named poison removal share allowance on eligible targets. |
| 2 | Direct Brood | 43, 44 | Missing | No directed take-10 or take-20 option. |
| 4 | Gain Bodyguards | 43, 44 | Table | Fixed followers described. GM supplies NPCs and manages their actions. |
| 5 | Protect the Brood | 43, 44 | Applied | Attack and damage until manually ended. |

## Alpha Male

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Melee Focus | 44 | Applied | Melee modifier added at level-up. |
| 2 | Hunting Call/Growl | 44 | Applied | Separate Survival and combat modes with applicable limits. |
| 4 | Natural Knowledge | 44 | Table | Player identifies plants and water with GM information. |
| 5 | Predator | 44 | Partial | Survival increases. Automatic critical not resolved. |

## Enclave Enhanced Deathclaw

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Intelligence Boost | 45 | Applied | Intelligence roll, native literacy and language training. |
| 2 | Melee Focus | 45 | Applied | Melee modifier added at level-up. |
| 4 | Tactical Aid | 45 | Applied | Attack or Defense assistance with level-based rounds and recipients. |
| 5 | Improved Critical | 45 | Missing | No adjusted threat range on sheet rolls. |

## Peacekeeper

*Fallout d20 Rules.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Weapon Focus | 28, 43 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 2 | Garner Trust | 28, 43 | Applied | Both skills receive the class-level adjustment. |
| 4 | Coordinate Efforts | 28, 43 | Missing | No directed take-10 or take-20 option. |
| 5 | Weapon Focus | 28, 43 | Applied | Selected focus adds to matched named attack. Item naming must agree. |
| 7 | Aura of Authority | 28, 43 | Missing | Shared progression text, but Aura activation checks only Vault Security Officer. |
| 8 | Command | 28, 43 | Partial | Follower level arrangements recorded. No linked roster or replacement tracking. |
| 10 | Aura of Authority | 28, 43 | Missing | Shared progression text, but Aura activation checks only Vault Security Officer. |

## Road Warrior

*d20_Apocalypse.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Improved Vehicle Modification | 61 | Applied | Contextual Craft, Drive or Jump modifier. |
| 2 | Improved Retain Control | 61 | Applied | Contextual Craft, Drive or Jump modifier. |
| 4 | Shot on the Move | 61 | Table | Movement or turn permissions are adjudicated during play. |
| 5 | Skillful Boarding | 61, 62 | Applied | Contextual Craft, Drive or Jump modifier. |
| 7 | Off-Roader | 62 | Missing | No off-road or collision calculation. |
| 8 | Collision Control | 62 | Missing | No off-road or collision calculation. |
| 10 | Free Driving | 62 | Table | Movement or turn permissions are adjudicated during play. |

## Salvager

*d20_Apocalypse.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Bargainer | 62 | Applied | Barter-context Diplomacy modifier. |
| 1, 4, 7, 10 | Jury-Rig | 62, 63 | Applied | Temporary Repair modifier scales by class level. |
| 2 | Scavenger | 63 | Applied | Activated scavenging Search bonus. |
| 2, 5, 8 | Mishap Sense | 63 | Applied | Scaling Reflex bonus on structure mishaps. |
| 7 | Treasure from Trash | 63 | Partial | AP spent. No permanent repair change on an item. |
| 10 | Master Scavenger | 63 | Missing | Missing daily alternative scavenging table roll. |

## Lawbringer

*d20_Apocalypse.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Community Support | 85 | Partial | TU award recorded. No inventory credit or standing-related loss. |
| 3 | Fast Tracker | 85 | Applied | Double-speed Survival penalty available. Ordinary full speed needs no adjustment. |
| 4 | Bring ’Em Back Alive | 85 | Table | Opponent HP decision. |
| 5 | Dodge Bullet | 85 | Applied | AP charged. Player declares hit and applies revised outcome. |

## Evolutionary

*d20_Apocalypse.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1, 4, 7, 10 | Development | 95, 96 | Partial | Development and mutation choices saved, Re-Evolution exchange handled. Conceal, damage and focus benefits lack play resolution. |
| 2, 5, 8, 10 | Additional Mutation | 96 | Applied | Extra points and bank tracked at advancement. |

## Ambassador

*D20 Future.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Diplomatic Immunity | 18 | Missing | Missing credential check against offense DC. |
| 2 | Open Arms | 18 | Applied | Activated Diplomacy competence. |
| 4 | Information Access | 18 | Table | Informant access and waived expense depend on NPC attitude. |
| 5, 8 | Stipend | 18 | Applied | Wealth credited at each applicable promotion. |
| 7 | Restricted Access | 18 | Applied | Activated Research or Computer Use bonus. GM grants clearance. |
| 10 | Select Consuls | 18 | Missing | No Reputation cap or shared benefits for designated consuls. |

## Dreadnought

*D20 Future.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Fearless | 21 | Missing | Fear immunity not reflected in conditions. |
| 1 | Stability | 21 | Applied | Activated opposed Strength or Dexterity modifier. |
| 1 | Unhindered | 21 | Missing | Worn armor penalty lacks the two-point improvement. |
| 2, 5, 8 | Ability Surge | 21 | Applied | Boost, Defense, uses, duration, fatigue and prevention cost. |
| 2 | Steamroller | 21 | Applied | Trip modifier available. Player handles movement. |
| 4, 7, 10 | Master Defender | 21 | Applied | Scaling Defense activation. Player confirms stance and armor. |
| 5 | Knockdown | 21 | Missing | No save DC from qualifying damage. Target resolves save. |
| 8 | Heavy Artillery | 21 | Missing | No adjustment to item size classification. |

## Engineer

*D20 Future.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Builder | 22 | Applied | Builder choices and skill bonuses granted. |
| 1, 4, 7 | Improve Kit | 22, 23 | Partial | Kit bonuses available. Item creation and held kit state unlinked. |
| 2, 5 | Quick Craft | 23 | Missing | No task time or associated DC calculator. |
| 2 | Superior Repair | 23 | Missing | No target repair HP roll or linked target record. |
| 4 | Reconfigure Weapon | 23 | Missing | No persistent item modifications or modifiers from them. |
| 4 | Sabotage | 23 | Missing | No dedicated check against feature DC. |
| 5, 6, 7, 8, 9, 10 | Craft XP Reserve | 23 | Partial | Reserve recorded at level-up. No spending ledger. |
| 7 | Quick Fix | 24 | Missing | No task time or associated DC calculator. |
| 8 | Weapon Upgrade | 24 | Missing | No persistent item modifications or modifiers from them. |
| 10 | Unflustered | 24 | Missing | No dedicated check against feature DC. |

## Field Officer

*D20 Future.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Leadership | 27 | Applied | Diplomacy check and selected ally skill bonus scale by tier. |
| 2 | Uncanny Survival | 27 | Applied | Daily timed Defense. |
| 4 | Tactical Expertise | 27 | Applied | DC based on recipient count, attack or Defense effect and action text. |
| 5 | August Leadership | 27 | Applied | Diplomacy check and selected ally skill bonus scale by tier. |
| 7 | Tactical Mastery | 27 | Applied | DC based on recipient count, attack or Defense effect and action text. |
| 8 | Commanding Presence | 27 | Partial | Ally removal works for recognized conditions. Opponent mode missing. |
| 10 | Action Trust | 27 | Applied | Local transfer and officer-funded roll adjustment. |

## Swindler

*D20 Future.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Cheat Fate | 31 | Applied | Once-daily reroll of the latest unresolved roll. |
| 2 | Thousand Faces | 31 | Applied | Disguise time roll. |
| 4, 7, 10 | Fortune's Favor | 31 | Partial | Timed Defense and AP work. Verify replacement once Dodge targeting is implemented. |
| 5, 8 | Warp Probability | 31 | Missing | No AP adjustment to another creature’s visible roll. |

## Technosavant

*D20 Future.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Salvage | 33 | Applied | Level-up grants the named feat. See the feat audit for its downstream effects. |
| 1 | Technocant | 33 | Applied | Language and literacy grant. |
| 2 | Robomancer | 33 | Missing | No task time or associated DC calculator. |
| 2 | Technophile | 33 | Applied | Activated Knowledge (technology) modifier. |
| 4 | Cybermancer | 33 | Missing | No task time or associated DC calculator. |
| 4 | Skilled Salvager | 33 | Applied | Activated Search competence on eligible wrecks. |
| 5, 8 | Down with Robots | 33 | Applied | Grapple and damage dice against declared robot targets. |
| 5 | Exotic Weapon Adept | 33 | Missing | No exotic nonproficiency penalty reduction. |
| 7 | Super Cybersurgeon | 33 | Applied | Activated Treat Injury competence. |
| 7 | Virtual Houdini | 33 | Missing | No task time or associated DC calculator. |
| 8 | Expeditious Salvager | 33 | Missing | No task time or associated DC calculator. |
| 10 | Build Prototype | 33 | Missing | No project eligibility or increased Craft DC. |

## Tracer

*D20 Future.pdf*

| Level | Feature | PDF pages | Status | What the sheet handles or needs |
|---|---|---|---|---|
| 1 | Target Species | 34 | Applied | Named target, skill and damage bonuses, paid selection change. |
| 1 | Urban Tracking | 34 | Applied | Level-up grants the named feat. See the feat audit for its downstream effects. |
| 2, 5, 8 | Swift Strike | 34 | Applied | Next qualifying damage roll receives additional dice. |
| 4, 7 | Uncanny Stealth | 35 | Partial | Level 7 penalty available. Level 4 full-speed exemption has no movement context. |
| 10 | Swift Tracking | 35 | Applied | Double-speed Survival penalty available. Ordinary full speed needs no adjustment. |
