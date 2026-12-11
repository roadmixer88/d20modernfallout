# PRD 002 · Skills interface

**Status** Draft for review

**Parent** [PRD 001 · Main character sheet UI](001-main-character-sheet-ui.md)

## Goal

A player can find every skill their character can attempt without training and see how each bonus or penalty affects the skill check.

## Skill list

- Build the Fallout skill catalog from Core Table 2-4, the individual compendium skill records, and the approved Fallout campaign rules. Apply individual check rules over the general table and campaign adjudications over the source defaults. Apply applicable species and background restrictions, progression unlocks, and reference-only designations. Keep first-level purchase restrictions distinct from restrictions on use. Track speaking and literacy in Campaign & notes. [Core skill table](../converted/core-skill-table.md) · [Fallout campaign skills](../fallout-ruleset.md#skills-languages-and-training)
- When Skills opens with no search or filter, show every campaign-eligible skill and specialty with a verified untrained skill check, plus eligible skills with purchased or granted ranks. Merge rank records with catalog entries by skill or specialty ID so each appears once. Display eligible entries with no ranks as 0 ranks, with their applicable check modifier, including +0 where appropriate.
- Label limited untrained uses and qualify the displayed modifier. Include Repair for jury-rigging and Sleight of Hand for concealing an item on the body by taking 10 where permitted. Surface Handle Animal’s untrained handle and push options as Charisma checks and Knowledge’s common-knowledge fallback as an Intelligence check. Ability-check fallbacks do not qualify a trained-only specialty for a zero-rank skill row. [Core Rulebook, PDF pp. 63–64, 68, 71 and 73](../../raw/D20%20Modern%20-%20Core%20Rulebook.pdf) · [Core skill descriptions II](../converted/core-skills-part-2.md) · [Core skill descriptions III](../converted/core-skills-part-3.md)
- Include Charisma-based Barter in the Fallout catalog and show it at 0 ranks. The project owner confirmed that Barter is usable untrained. Apply Fallout’s negotiated-trade rules to Barter. [Fallout d20 Rules, PDF p. 22](../../raw/Fallout%20d20%20Rules.pdf) · [Fallout Barter](../converted/fallout-player-perks-classes.md#barter)
- Show skill name, ranks, signed check modifier, and relevant eligibility on the row. Use the character record sheet’s skill name, key ability, ranks, and modifier grouping. Preserve fractional ranks and class-skill context. Keep rank editing in advancement. [Character record sheet, PDF p. 1](../../raw/D20%20Modern%20-%20Charsheet.pdf)
- Search and filters can narrow the list. Provide a way to clear them and recover the full list. Preserve the query, filter, scroll position, and triggering control when closing skill details.

Make the resolved skill catalog available to the sheet. The current rules API publishes curated overrides. The structured compendium also contains the Core skill table and individual skill records needed for the default list. Search each specialty by family name and specialty name. [Published compendium](../../packages/compendium/README.md) · [Structured Core skill table](../../rules/converted/core-skill-table.json)

## Per-skill modifiers

- Give every skill row a labeled **Manage modifiers** action in its details. A player can add, edit, and remove multiple manual modifiers for that skill, including when it has 0 ranks. Each entry has a required source label and a signed whole-number amount. Show the source and sign for each entry, even when entries cancel out. Allow separate entries with the same source label.
- Show the contribution from ranks, the key ability modifier, and any supplied modifiers alongside manual modifiers. Identify where modifiers come from, such as a feat, equipment, or a player-entered circumstance. Edit or remove manual entries independently. Show the supplied breakdown when available and indicate when it is missing.
- Show the effective check modifier on the row and in its details. Preserve fractional ranks on display and count only whole ranks toward the modifier. Count each applicable contribution once. Use Core stacking for supplied effects with known types and show any excluded contribution with its source and reason. The first-release proposal treats manual entries as persistent untyped adjustments to the sheet total. [Core Rulebook, PDF pp. 43–49](../../raw/D20%20Modern%20-%20Core%20Rulebook.pdf) · [Core checks and stacking](../converted/core-skills-part-1.md)
- Save manual entries in the existing Rowan browser-storage record, keyed by skill or specialty ID. Load legacy saves with an empty manual modifier list and preserve previously saved character fields and inventory. Use explicit Save and Cancel. Blank sources and malformed amounts show inline errors. Cancel discards the draft. Confirm removal or offer undo.
- If browser storage is unavailable, follow the existing sheet behavior and apply the change for the current session. Tell the player the change is session-only. [Character storage](../../apps/web/src/character-storage.js)
- On desktop and mobile, keep source labels, signs, amounts, and controls readable. Give repeated actions accessible names that identify the skill or entry, support keyboard operation, and return focus to the action that opened the editor.

## Acceptance criteria

| ID | Scenario | Expected result |
| --- | --- | --- |
| SK-01 | Open Skills from the Rowan sheet with empty browser storage and again with a legacy Rowan save. Check the result against a reviewed Fallout catalog fixture. | Each eligible untrained skill or specialty appears once. Missing ranks display as 0, and eligible skills with ranks retain them. The legacy save retains its existing fields and inventory and loads with no manual modifiers. Use separate rules fixtures for species restrictions and progression unlocks. |
| SK-02 | Search for a specialty and inspect Repair, Sleight of Hand, and Barter at 0 ranks. Test Knowledge and Handle Animal ability-check fallbacks. | Search finds the intended specialty. Conditional skill rows identify their permitted use. Ability-check fallbacks are labeled as such. Barter shows its Charisma-based check modifier. Clearing the search and filters restores the complete list. |
| SK-03 | On a zero-rank skill with a +2 baseline, save a +3 bonus and a −1 penalty from different sources. Change the penalty to −3, then remove the bonus and reload the Rowan sheet. | The row and details show +4, then +2 with both entries still visible, then −1 after removal and reload. The remaining penalty retains its source. Other skill and specialty values stay intact. |
| SK-04 | Add a manual −1 penalty to a skill whose +4 baseline already includes a sourced +2 bonus. Inspect Rowan’s Survival with 1.5 ranks and +0 Wisdom. | The first skill shows +3 and lists each contribution once. Survival shows 1.5 ranks and a +1 check modifier before other applicable modifiers. A supplied effect suppressed by stacking or applicability remains visible with the reason. |
| SK-05 | Try an empty source and malformed amount, then cancel the edit. Repeat with valid entries while simulating unavailable browser storage. | Invalid inputs show errors and Cancel restores the previous state. Valid entries update the row and details for the current session. The status says they are saved for this session, and reopening with working storage restores the last persisted values. |
| SK-06 | On a narrow viewport, use the keyboard to find a skill, edit two modifiers, and return to the list. | The source labels, signed amounts, and actions stay legible. Focus returns to the triggering control and the list retains its position and filters. |

## Decisions for review

- Review the proposed persistent untyped manual entries. Decide whether players also need typed entries, activation controls, or one-check adjustments.
- Confirm whether zero-rank, trained-only skills should also be discoverable from Skills as unavailable entries or through advancement.
