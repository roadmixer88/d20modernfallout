# Shared calculation opportunities

## Completed priority 1

[Overview](../apps/web/src/views/overview.jsx) and [chem effects](../packages/rules/chem-effects.js) now share [character totals](../packages/rules/character-totals.js).

- **Maximum HP.** Apply the condition-induced Constitution modifier change per character level. Retain the existing sheet convention of one HP per level as a floor on maximum HP. Display the actual change after the floor and move current HP by that change once. Current HP can fall below the floor. Temporary HP pools remain separate. If the maximum is unknown, applying or removing a condition leaves current HP unchanged and normal healing requires a recorded maximum. Core PDF pp. 40–41, 143 and 216.
- **Saving throws.** Start from the recorded total, reconcile any incomplete breakdown, then add ability changes and applicable conditions once. Fortitude, Reflex and Will use Constitution, Dexterity and Wisdom respectively. A recorded zero is valid. An unavailable total prevents the roll and leaves a pending chem event unresolved. Resolve dose expiration saves after removing the dose effects. Apply radiation-only modifiers before stacking in the radiation context. Core PDF pp. 133–134 and Fallout PDF pp. 52–53, FALLOUT-23.

Run `npm test -- overview.test.jsx chem-effects.test.js character-sheet-consumables.test.jsx` for focused coverage. The saved character format is unchanged.

## Completed priorities 2 and 3

- [Character creation](../packages/rules/character-creation.js) applies the species change or Super Mutant Intelligence replacement, followed by eligible unconditional trait modifiers. The draft validates the resulting score before the level-one minimum. A Deathclaw starting at Intelligence 3 reaches 0 without Domesticated and 1 with it. Fallout PDF pp. 8–9 and 13–16, FALLOUT-09.
- [Defense](../packages/rules/defense.js) uses the same base contributions as creation. Size uses the Defense adjustment independently of attack. For older sheets, retain unexplained recorded modifiers when replacing armor. Apply the active Dexterity cap after adjustments, including a cap of zero. Core PDF pp. 13, 21, 110–111 and 131–134, CORE-01.
- [Starting gear](../apps/web/src/pages/starting-gear.jsx) calls the shared [dice engine](../packages/rules/dice.js) for d100 rolls. The dialog retains the first roll when reopened. Core PDF pp. 6–7 and Fallout PDF p. 11.

Run `npm test -- creation-adjustments.test.js character-creation.test.jsx overview.test.jsx starting-equipment.test.js` for focused coverage.

## Patterns for advancement work

- Across 78 source classes, 735 progression rows each encode six statistics. Read a single row per class for base attack, three saves, Defense and Reputation. A raw `add` in a progression table does not indicate a new award each level. Strong Hero base attack at level 2 is +2. Adding the level 1 row would incorrectly give +3. See Core PDF pp. 21–22 and 40–42. Run `node scripts/analyze-rules.js --trigger class-level-row --summary`.
- Parameterize the AP award with the class base and new total character level. Preserve unspent points and apply each award once. A base of 6 at total level 6 grants 9, bringing a balance of 2 to 11. Core PDF pp. 40–41, Fallout PDF p. 23 and [campaign awards](fallout-ruleset.md#L196).
- For HP advancement distinguish the initial maximum from a new class at later levels. Check the class or species die, current Constitution modifier and minimum gain of 1. Core PDF pp. 13 and 40–42, Future PDF pp. 173–174. Review species overrides and separate retroactive Constitution adjustments before extending [level one](../packages/rules/character-creation.js).
- Reuse the existing [skill check grouping](../packages/rules/skill-check.js) after evaluating conditional applicability. Compare five Repair bonuses under `--mechanic skill-bonuses --target skill.repair.check`. Preserve untyped bonuses, exceptions and specialized scopes. Core PDF pp. 49 and 179, Apocalypse PDF pp. 62–63, Fallout PDF pp. 23 and 25–26.

These are source comparisons. Apply selected campaign overrides before constructing runtime inputs. Keep the analysis modules outside the client bundle.
