# Fallout perk automation audit

**60 perks reviewed.** 13 Applied, 3 Partial, 35 Missing, 9 Table, 0 Excluded. Applied includes explicit player activation for a qualifying situation. Partial means some benefit or supported save format is missing. Missing includes effects needing a new calculation workflow. Table covers external decisions and actions without a current sheet calculation.

All 60 [published perks](../../packages/compendium/campaign-rules.js) match both the starting and [general feat lists](../../packages/compendium/feat-options.js) by ID. All are selectable subject to prerequisites, origin restrictions and repeat caps. All 60 prerequisite expressions returned determinate checks in a synthetic level 11 Human fixture. That checks expression support, not every combination of eligible builds. The [advanced bonus list](../../packages/compendium/advanced-bonus-feats.js) adds Exotic Weapon Proficiency (Energy Weapons) as a class-specific feat under FALLOUT-37, outside the 60 perk records.

## Findings to reproduce

- **High — permanent stats and skills.** Using Rowan's recorded totals with no armor or conditions, compare Defense and DR before and after adding Dodger and Tough Hide. Both stayed at 14 and 0. The expected changes are +2, +7 and +3 DR. At 1 HP, adding Adrenaline Rush and Die Hard left STR 14 and Fortitude +4 rather than 15 and +9. Adding the corresponding skill perks also left Barter, Move Silently, Survival and Treat Injury unchanged. Rerun on clean creation and advancement, then reload to check for double counting.
- **High — advancement and recovery.** Inspect the level HP formula with Brutish Hulk and the surgery dice with Healer. Both paths use ordinary values. Add deterministic Deathclaw and medic fixtures before changing either formula.
- **Medium — repeat selections.** On a Human with CON and INT 16, the starting picker accepts a second Snake Eater or Rad Resistance. [Creation](../../apps/web/src/character-creation.js) saves repeated picks as one row with two sources. Passing that row to the activation list produced +2 and +1 respectively instead of +4 and +2. Swift Learner already counts merged sources. Test separate level-up rows and merged rows.

## Evidence key

Page numbers refer to *Fallout d20 Rules.pdf* and the [reviewed extracts](../converted/fallout-player-perks-classes.md#feats-and-perks), including [campaign corrections](../rules-adjudication-questions.md). Evidence covers code tracing, synthetic rule probes and 28 passing focused tests in specialized-activations, fallout-activations, advancement and feat-preview. Individual table rows were not each exercised in a browser.

- **Use** — [perk actions](../../packages/rules/fallout-activations.js), [lifecycle](../../packages/rules/activations.js), [sheet rolls](../../apps/web/src/pages/character-sheet.jsx).
- **Totals** — [Defense](../../packages/rules/defense.js), [saves](../../packages/rules/character-totals.js), [scores](../../packages/rules/ability-check.js), [DR](../../packages/rules/damage.js).
- **Level** — [preview](../../packages/rules/advancement.js), [commit](../../packages/rules/level-up.js), [awards](../../packages/rules/level-awards.js).
- **Skills** — [creation](../../apps/web/src/character-creation.js), [check modifiers](../../apps/web/src/skill-totals.js), [passives](../../packages/rules/class-effects.js).
- **Gear** — [loadout](../../apps/web/src/equipment.js), [inventory](../../apps/web/src/character-inventory.js), [armor penalties](../../apps/web/src/skill-totals.js).
- **Combat** — [rolls](../../apps/web/src/views/combat.jsx), [incoming damage](../../apps/web/src/views/damage.jsx).
- **Care** — [treatment](../../packages/rules/core-activations.js), [medical effects](../../packages/rules/medical-activation.js), [chems](../../packages/rules/chem-effects.js), [radiation](../../packages/rules/damage.js).

| Perk | PDF p. | Status | Sheet effect or remaining work | Evidence |
|---|---|---|---|---|
| Adrenaline Rush | 17 | Missing | HP below half never adds 1 STR. Daredevil’s same-name feature is separate. | Totals |
| Armor Proficiency (powered) | 17 | Applied | Equipped powered armor honors proficiency and the seven listed skills (FALLOUT-35). | Gear |
| Better Criticals | 17 | Applied | Declare confirmation to add 1d6 once to the next damage roll. | Use |
| Bonsai | 17 | Applied | Rolls 1d4 per declared seven-day harvest and gates weekly use. Fruit inventory stays manual (FALLOUT-36). | Use |
| Bracing | 17 | Missing | No standing effective-size adjustment for the qualifying equipment check. | Gear |
| Brutish Hulk | 17 | Missing | Level gain uses ordinary HP. No doubling for qualifying Deathclaws. | Level |
| Cancerous Growth | 17 | Missing | No +2 natural healing. Limb recovery stays at the table. | Care |
| Crazy Bomber | 17 | Missing | No failed-by-five crafting outcome or component retention tracking. | Skills |
| Death Sense | 17 | Applied | +5 to next qualifying Listen or Spot check. | Use |
| Demolition Expert | 17 | Missing | No creator-specific extra 1d6 damage. Timing remains at the table. | Combat |
| Die Hard | 17 | Missing | No +5 saves below 20% HP or persistence until healed past 20%. | Totals |
| Dodger | 17 | Missing | No +2 Defense. | Totals |
| Drunken Master | 17–18 | Missing | No conditional +2 unarmed attack modifier. | Combat |
| Faster Healing | 18 | Missing | No +2 natural healing per pick, up to three. | Care |
| Flexible | 18 | Table | Stand and move up to 10 ft as one action (FALLOUT-25). Position and opportunity remain external. | Combat |
| Flower Child | 18 | Missing | Addiction and aftereffect duration lack the two reductions. Reconcile chance with campaign save rules first. | Care |
| Ghost | 18 | Applied | +2 on the next Move Silently check in eligible light. | Use |
| Harmless | 18 | Applied | +2 on the next pickpocket Sleight of Hand check. | Use |
| Healer | 18 | Missing | Medical kit still uses d4 and surgery uses d6 per patient level. Missing d8 and d12 substitutions. | Care |
| Heave Ho! | 18 | Missing | No +5 ft thrown distance per pick, up to three. | Gear |
| Hide of Scars | 18 | Applied | +5 DR on one declared non-fire hit. | Use |
| Hit the Deck | 18 | Missing | No successful Reflex option for quarter area damage rounded down (FALLOUT-25). | Combat |
| Lead Foot | 18 | Table | Two-category speed declaration belongs to the vehicle scene. | Combat |
| Light Step | 18 | Missing | No 50% consequence check after the specified failure margin. | Skills |
| Living Anatomy | 18 | Partial | +2 damage works. Free Treat Injury rank absent from ranks and prerequisites. | Use, Level |
| Loner | 18 | Missing | No away-from-allies +1 circumstance mode for combat and skills. | Combat, Skills |
| Master Thief | 18 | Missing | No +3 Disable Device or Sleight of Hand. | Skills |
| Master Trader | 18 | Missing | No favorable 5% exchange adjustment. | Skills |
| Medic! | 18 | Missing | No +2 Treat Injury. | Skills |
| More Criticals | 19 | Applied | Next declared confirmation gains +1 per pick up to three. Use the attack roll control. | Use |
| Mutate | 19 | Missing | No replacement trait prompt or recalculation of old and new effects at level 9+. | Level |
| Negotiator | 19 | Missing | No +2 Barter. Distinct from the class. | Skills |
| Night Vision | 19 | Table | Player declares the local lighting around the character. | Combat |
| Pickpocket | 19 | Table | Opponent’s Spot penalty needs an opposing actor. No NPC sheet here. | Skills |
| Powered Melee Weapon Proficiency | 17 | Missing | Combat does not derive the corresponding proficiency penalty or its removal. | Gear |
| Psychotic | 19 | Missing | Psycho and withdrawal do not adjust for this perk. | Care |
| Pyromaniac | 19 | Applied | Adds 1d6 on the next declared qualifying fire damage roll. | Use |
| Quick Pockets | 19 | Table | Opportunity exception on retrieving equipment. | Combat |
| Quick Recovery | 19 | Table | Stand as a free action under the stated conditions. | Combat |
| Rad Child | 19 | Missing | No prevention of immediate radiation damage or +2 natural healing during exposure. Accumulation must remain. | Care |
| Rad Resistance | 19 | Partial | Radiation save works, but two creation picks in one row give +1 instead of +2. | Use |
| Ranger | 19 | Missing | No +2 Knowledge (earth and life sciences). | Skills |
| Salesman | 19 | Missing | No favorable 5% Barter adjustment. | Skills |
| Sharpshooter | 19 | Missing | No range-increment penalty adjustment beyond the fifth increment. | Combat |
| Silent Death | 19 | Missing | No damage doubling after the qualifying approach. | Combat |
| Silent Running | 19 | Table | No movement-aware skill penalty exists to waive. Player handles movement state. | Skills |
| Slayer | 20 | Missing | No unarmed automatic critical confirmation in the roll workflow. | Combat |
| Snake Eater | 20 | Partial | Poison save works, but two creation picks in one row give +2 instead of +4. | Use |
| Sniper | 20 | Missing | No automatic confirmation for qualifying firearm criticals. | Combat |
| Stat! | 20 | Table | Opportunity exceptions for treatment and stabilization. | Care |
| Steady Arm | 20 | Missing | No modified Burst Fire penalty in the attack workflow. | Combat |
| Stonewall | 20 | Applied | +2 stability on the next declared resistance check. | Use |
| Strong Back | 20 | Missing | No effective carrying Strength increase per pick, up to three. Gear totals weight only. | Gear |
| Stunt Man | 20 | Applied | Rolls 1d6 reduction on the next declared fall or explosion. | Use |
| Survivalist | 20 | Missing | No +2 Survival. | Skills |
| Swift Learner | 20 | Applied | Adds one skill point per prior pick to each new level, including merged sources, capped at three. | Level |
| Talon of Fear | 20 | Table | Effect on the opponent requires GM poison selection. | Combat |
| Thief | 20 | Missing | No +2 Disable Device or Move Silently. | Skills |
| Tough Hide | 20 | Missing | No +7 Defense or +3 DR. | Totals |
| Way of the Fruit | 20–21 | Applied | After declared consumption, d12 resolves HP, timed score or skill bonus, or vision. Player ends timed effects (FALLOUT-26). | Use |
