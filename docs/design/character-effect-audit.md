# Character sheet effect audit

The counts below are a December 13, 2026 snapshot before the passive bonus update. Creation, advancement and reload now account for passive skill checks, saves, Reputation, Wealth, Defense, damage reduction and melee modifiers. HP-dependent bonuses follow current HP. See [FALLOUT-38 and FALLOUT-39](../rules-adjudication-questions.md) for the level gain and save thresholds.

Older created characters receive missing starting awards once. Level-up awards and named adjustments retain their credit. Unlabeled manual adjustments cannot be distinguished from base totals. Starting Profession Wealth can only be inferred at level 1. Historical HP rolls are preserved.

## Combat update · December 13, 2026

The audit tables below and in the linked inventories describe the original review. Use this section for the current combat workflow.

| Sheet entry point | Applied by the sheet | Player input or remaining boundary |
|---|---|---|
| Overview or Combat → Attack options | Power Attack and Combat Expertise limits, attack and damage tradeoffs, vehicle speed, range, shooting into melee, nonlethal melee, Sunder and improvised damage by size. | Choose the target context. Distance uses feet. Item range, size and attack modes depend on recorded game profiles. Fixed 1-point Diminutive damage, item breakage, ammunition and vehicle skill checks remain manual. |
| Named roll options | Smart Weapon and Weapon Finesse use the highest eligible modifier by default with a manual override. Focus, specialization, applicable extra dice, threat range and confirmation use the selected profile. | Confirm the hit on the declared target. Use Confirmed critical when adjudicating outside the sheet or changing an attack outcome after an AP adjustment. Check cover, expenditure and other positioning requirements before declaring modes. |
| Unarmed strike and full attacks | Martial arts and Brawl tiers, knockout attacks, Streetfighting, Slayer, Silent Death, iterative and off-hand modifiers, Flurry of Blows and Lightning Shot. | Declare qualifying circumstances. Hand use can be supplied when size is unknown. Individual attack rolls remain separate so players can change targets or stop. |
| Defense | Contextual Defense includes relevant dodge effects, Expertise, Uncanny Dodge, Dexterity denial, Smart Defense, position and touch attacks. | Select incoming circumstances. Enemy modifiers are shown for the table. The ordinary Defense total stays general. |
| Situational abilities and follow-ups | Dead Aim, Loner, Combat Throw and shared opportunity accounting including Opportunist and Agile Riposte. Cleave, Scourge and Hellspawn reuse the attack bonus after rolling damage. Knockdown shows the Fortitude DC before target reductions. | Declare interruptions, misses and qualifying enemy outcomes. Enforce one opportunity per opponent and resolve off-sheet saves and morale effects at the table. |
| Combat → Damage | Save rolls with AP adjustment, Evasion variants, Hit the Deck, DR, temporary HP, massive damage checks and Daredevil Delay Damage. | Declare damage type and eligibility for half damage. Explorer’s Evasion uses Future’s wording without Core's light-armor restriction. Pending HP loss and massive checks survive reload. |

Choices shared across tabs are temporary. Advancing the round clears them. Spent round abilities and delayed damage use saved browser state. Automatic confirmation satisfies both Heavy Handed checks. Damage multiplier increases add together. Increased Damage adds half the average of the rolled base copies, rounded down, before extra dice. Massive damage triggers at equality. Resolve protection immediately for Delay Damage and check massive damage when delayed HP loss applies.

See [CORE-11, CORE-21, CORE-25, CORE-56–57 and FALLOUT-04, 25, 40–41](../rules-adjudication-questions.md). Sources include Core PDF pp. 24, 78–90, 110, 131–142, 157, 167–177, 184, Fallout PDF pp. 15–22, 30–32, 37–42, 45, Future PDF pp. 21, 26, 31 and Apocalypse PDF p. 59. Separate workflows remain for traps, ambushes, mutation-specific attacks and opponents outside the roster.

## Original findings

**Start with passive bonuses at creation, promotion and reload.** A character can qualify for a feat, select it and see it in Progression while still rolling the wrong modifier. These gaps affect ordinary play without a visible warning.

| Inventory | Applied | Partial | Missing | Table | Entries |
|---|---:|---:|---:|---:|---:|
| [Feats](audit-feats.md) | 13 | 9 | 84 | 12 | 118 |
| [Talents](audit-talents.md) | 34 | 10 | 26 | 1 | 71 |
| [Fallout perks](audit-perks.md) | 13 | 3 | 35 | 9 | 60 |
| [Advanced class features](audit-class-features.md) | 153 | 39 | 79 | 20 | 291 |
| **Total** | **213** | **61** | **224** | **42** | **540** |

Applied includes effects triggered by the player. Partial means some paths or components work. Missing means the mechanical benefit is absent, even if its text or prerequisites are present. Table means the main outcome depends on narration, positioning or an external participant. The **285 partial or missing entries** are a review backlog. One change can address several rows. A feature granting a feat and the benefit of that feat are checked separately.

## Recommended order

| Priority | Work | Check at the sheet |
|---|---|---|
| 1 | Passive bonuses and saved-character consistency | Create a hero with Alertness and Great Fortitude. Compare with a hero taking them later. Spot and Fortitude should each gain +2 exactly once, including after reload. Verify Renown, Windfall, repeated selections and later-trained skills. Core PDF pp. 80, 85–88, 90. |
| 2 | Defense, HP, saves and recovery | Test Tough Hero DR against qualifying and bypassing damage. Check Dodger and Tough Hide separately. Cross the Adrenaline Rush and Die Hard thresholds in both directions. Verify Brutish Hulk on level gain, Healing Knack on Treat Injury and Healer on kit and surgery dice. Core pp. 25, 30, 75–76. Fallout PDF pp. 17–20. |
| 3 | Context-sensitive rolls | Cover Melee Smash tiers, unarmed damage progression, named attack choices, Dreadnought armor penalties and Smart Weapon. Compare the same roll on Overview and Combat. For Evasion, retain the approved prerequisite equivalence and add a separate qualifying save and damage workflow. Core pp. 22–24, 168–169, 172, 177. Future PDF pp. 21, 26. |
| 4 | Existing activation and roll controls | Add Investigator Sixth Sense, Peacekeeper Aura of Authority and Cool Under Pressure. Preserve Opportunist's spent round even if the player ends the marker. Test a second AP with Daredevil 4. Core pp. 24, 30, 174, 184. Fallout pp. 28, 43. |
| 5 | New workflows | Group project time, material budgets and crafting XP. Then address scavenging tables, travel, companions and opposed social effects. Automate the character-side check, resource use and duration independently of an NPC decision. See the individual class rows for sources. |

When correcting passive totals, preserve manually entered adjustments. Some older characters may already include a bonus in a recorded total. Use a source breakdown to distinguish an unapplied award from an existing contribution. Keep skill ranks separate from skill check bonuses.

## Evidence and boundaries

- The [campaign catalog](../../packages/compendium/campaign-rules.js) contains 97 feat records. Class pools and fixed awards contribute 21 more distinct feat IDs. The 60 perks are counted separately even when they appear in feat selectors. The [basic class section](audit-talents.md#basic-classes) checks all six schedules separately from talent effects.
- The 46 advanced classes have 430 class levels. Of these, 123 award only a bonus feat and 307 carry 338 other feature awards. Three of those 307 also grant a bonus feat (Lawbringer 4 and Engineer 6 and 9). Repeated links to the same rule within one class are grouped. Evolutionary development choices are assessed under Development. Separate catalogs of mutations, powers, traits, occupations, species and equipment are outside this count.
- Review combined source-linked rules, code tracing and synthetic sheet checks. A level 13 character with Investigator 10 received a 2d6 AP pool for Spot instead of 3d6. Peacekeeper 10 received no Aura option while Vault Security Officer 10 did. Commander 1 offered both Tactical Bonus modes but disabled them at zero rounds. The inventories include additional probes and paths.
- All 403 existing tests passed in 68 files. These tests do not establish full coverage. The audit did not manually play every combination. No application logic, character saves or catalog records were changed.

## Decisions to separate from implementation

- Commander 1 and Master Tech 1 currently round down to zero rounds. Retain that behavior pending a campaign ruling on a minimum duration. Fallout PDF pp. 32–33, 36–37.
- Paladin currently treats every selected Knight as a retainer. A per-recipient designation would distinguish other Knights without guessing from their class. Fallout PDF pp. 24–25.
- NPC reactions, off-sheet targets and scene-specific eligibility still require table input. Players can declare circumstances while the sheet handles known arithmetic.
