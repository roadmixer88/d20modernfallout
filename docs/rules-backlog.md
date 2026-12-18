# Rules regression backlog

This review covers the 22 decisions initially marked unverified in the [decision map](../scripts/rules-adjudications.js). The [campaign rulings](rules-adjudication-questions.md) control where the books differ. Page numbers refer to PDF pages. Code paths below start in `packages/rules/` unless qualified. Test names are under `apps/web/src/`.

The items below track regression cases and steps players handle at the table. A passing suite only covers the behavior it asserts. The class baseline records catalog values at `490a0a5` and requires independent comparison with the cited tables before any update.

## Guide review queue

Filter the local `reports/rules-coverage.csv` to **unverified** after verification. These passages lack a workflow classification. They may be introductions, optional variants, individual exceptions or rules already supported elsewhere. Review individual mechanics before changing their status.

1. Start with combat, weapons and armor. Check helping allies, area attacks, Knockout Blow, ammunition types and suit modifications against the roll preview, actual roll and history.
2. Check advancement and prerequisites in the classes and feats guides. Separate campaign choices from setting-specific classes such as Purifier and Bughunter. Check the imported feat tables for exceptions to the usual prerequisites.
3. Review campaign and character passages on Reputation, occupations, age and carrying capacity. Verify that the creation preview, saved hero and later level increases agree.

The sheet relies on the player or GM to identify strenuous actions, resolve poison on another character, confirm targets and reach, and supply missing weights. Test these handoffs when changing the corresponding controls. For supported workflows already marked partial, prioritize exceptions that change eligibility, roll modifiers, action use, resource cost or persisted state.

## High priority · Actions and timing

| Decision and source | Current behavior | Player responsibility |
| --- | --- | --- |
| FALLOUT-08 · Fallout p. 16, Core p. 82 | Tested Rabid alone, chained kills, one choice per hit with Cleave or Great Cleave, and persistence of spent Cleave. | The player confirms a lethal hit and another foe in reach. Reload clears transient choices. |
| FALLOUT-36 · Fallout p. 17 and campaign timing | Tested a seven-day wait, independent tree timers, unclaimed harvests and reload in `pages/situational-abilities.test.jsx`. | Players advance days or weeks and roll once per harvest. Old saves without a recorded date start on day zero. |

## Medium priority · Character and roll boundaries

| Decision and source | Evidence and remaining check |
| --- | --- |
| CORE-03 · Core pp. 20, 29 | `core-adjudications.test.jsx` checks 24 points for INT +1 and 16 for −1 at creation, then 6 and 4 on multiclass entry. Check a saved level with skill points fully spent. |
| CORE-05 · Core pp. 26–28 | `talent-preview.test.js` covers paid language ranks. Check `core-activations.js` on a multiclass Smart 3 hero with INT +2 and four Decipher Script ranks. Expect +5 spoken and +9 written, excluding other modifiers. |
| CORE-16 · Core pp. 97, 101 | `core-adjudications.test.jsx` checks Benelli M4 and Mossberg equipped profiles and Beretta M3P rate S. Exercise a reload from an empty magazine. |
| CORE-17 · Core pp. 82–83, 102 | `core-adjudications.test.jsx` checks WIS 12 with Far Shot, WIS 13 without it, and WIS 13 with it at creation and promotion preview. Verify an invalid submitted level also fails. |
| CORE-26 · Core pp. 59–60, 182–184 | `core-adjudications.test.jsx` checks INT by default, the melee waiver at Investigator 4, the independent improvised penalty and exclusion of shooting. Verify the GM-approved DEX substitution for precision separately. |
| FALLOUT-02 · Drugs in the Wasteland p. 1 | Tested Mentats at 20 and 21 and Orange Mentats at 40 and 41 in `chem-effects.test.js`. The sheet tests cover benefits and expiry. |
| FALLOUT-13 · Fallout pp. 6–9 | `species-options.test.js` checks the Deathclaw summary. Save and reload Toughness plus two eligible selections. Reject missing or ineligible choices. |
| FUTURE-02 · Future p. 13 | `feat-preview.test.js` checks Craft Cybernetics with Core specialty names. Lower electronic ranks from 10 to 9 and earth and life sciences from 5 to 4 independently. Check Mastercrafter too. |
| FUTURE-08 · Future p. 18 | Tested Open Arms at Ambassador levels 3 and 5 for +1 and +2 Diplomacy. A higher competence bonus wins. |
| FUTURE-09 · Future pp. 21–22 | `class-entry.test.js` covers all advanced classes with high ranks and empty records. Keep other Engineer prerequisites met and compare Craft (electronic) 5 versus 6. |
| FUTURE-20 · Future pp. 27, 29–30, 33 | Tested Field Officer 5 Uncanny Survival for +2 Defense and expiry. Players halve time manually, using 2½ from 5 where possible or 2 in whole units, with a one-unit minimum. |
| FUTURE-91 · Future p. 207 | Tested removing Neutrad Dependency. Re-Evolution rejects a 5 MP allowance and accepts 6 MP. |
| FUTURE-92 · Future p. 204 | Tested exchanging one 4 MP Ability Decay while preserving the other on reload. Check the corrected creation example separately (7 MP less 6 for Enlarged Form leaves 1 MP). |
| APOCALYPSE-05 · Apocalypse p. 61 | `campaign-progression.test.js` checks cumulative Road Warrior BAB at levels 8–10 (+6, +6, +7). Check the displayed attacks (+6/+1, +6/+1, +7/+2), then add Strong 1 and expect +7/+2, +7/+2, +8/+3. |

## Lower priority · Manual procedures and remaining class checks

| Decision and source | Evidence and remaining check |
| --- | --- |
| CORE-34 · Core pp. 362–363 | `packages/compendium/setting-options.js` describes the optional pool. For an authorized psionic class at level 2, track five free daily manifestations across level-zero powers, then 1 PP each. Keep Wild Talent's three uses per 24 hours separate. |
| FALLOUT-09 · Fallout p. 14 | `apps/web/src/pages/character-creation.jsx` accepts final Intelligence. The player resolves d100 first. Check guidance for 20 (subtract 1d4) versus 21 (subtract 2). |
| FALLOUT-21 · Fallout pp. 62–63, 70 | The SIG Sauer 14mm profile in `packages/compendium/setting-profiles.js` reads 2d8−1. Check the equipped roll separately from manual Super Mutant longarm adaptation at 75% of price, one week, DC 20. |
| FALLOUT-30 · Fallout p. 37 | Master Tech rows list Creation at levels 8 and 10. `packages/compendium/setting-options.js` describes the manual limits. Check no grant at 7, ceilings of 2,000 and 5,000 respectively, or 2,500 and 6,250 with a relevant kit. |
| APOCALYPSE-04 · Apocalypse p. 62, Core p. 179 | `campaign-progression.test.js` checks all Salvager projections. Keep displayed Defense 1/1/2/2/3/3/4/4/5/5 and Reputation 0/0/1/1/1/2/2/2/3/3 aligned with the corrected rows. |
| PAST-02 · Past p. 35 | The same projections check Expedition Explorer 10 Defense +7 and Reputation +5. Verify Sidekick survives advancement and reload separately. |
