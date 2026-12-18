# Compendium analysis

Run these commands from the repository root with Node 24 or newer. No API process or database is required.

```powershell
node scripts/analyze-rules.js --summary
node scripts/analyze-rules.js --mechanic action-points --reviewed
node scripts/analyze-rules.js --collection rules --subject class-features --summary
node scripts/analyze-rules.js --collection equipment --summary
node scripts/analyze-rules.js --mechanic effect --trigger level-gained --target action-points.current --summary
node scripts/analyze-rules.js --mechanic effect --modifier competence --target skill.repair.check
node scripts/analyze-rules.js --pilot --stacking highest --target skill.repair.check
node scripts/analyze-rules.js --topic recovery
node scripts/analyze-rules.js --target skill.repair.check
node scripts/analyze-rules.js --mechanic bonus-feats --kind class --summary
node scripts/analyze-rules.js --mechanic darkvision --published
node scripts/analyze-rules.js --related core.skill.repair --json
node scripts/analyze-rules.js --ruling CORE-04
node scripts/analyze-rules.js --id core.class.strong-hero --json
node scripts/find-rule.js --text "Second Wind"
```

Use `--help` for all filters. Values are exact and filters combine. A fact is one classification of a source record. Counts for different mechanics overlap. Summary patterns count facts. Use `--json` for original evidence, field paths, relationships and matching campaign descriptions. A reverse link points back to the record that supplied the relationship. Related sources without a matching classification can appear with an empty facts list.

## What the results mean

The [analysis index](../packages/compendium/analysis/index.js) defaults to 3,879 source records in 107 files. Its [primary classifications](../packages/compendium/analysis/domains.js) span 15 topics and 62 subjects. Use `--collection rules` for 963 campaign rules and `--collection equipment` for 233 equipment records. These are separate views with overlapping IDs. Classification uses kind, section, title and class context. Check the returned basis before generalizing a result.

The [extractor](../packages/compendium/analysis/extract.js) found 10,354 operation, target and value triples under 14 fields in 1,840 records, plus 1,535 explicit ID references. The remaining 2,039 records still have subject coverage. Use [source search](../scripts/find-rule.js) for prose, tables and conditions outside structured effects.

The [vocabulary](../packages/compendium/analysis/vocabulary.js) groups 1,450 raw targets into 1,404 search targets. Effects retain original names, formulas and conditional metadata. Use `--operation`, `--modifier`, `--trigger` and `--stacking` to filter the same effect. Summary vocabulary counts describe extracted effects only. Unspecified means the field was absent. Custom stacking retains the original text. Class progression rows are cumulative lookups, distinct from level gains. See the [calculation review](calculation-review.md).

The five detailed source comparisons below contribute 323 facts from 168 records. Of those records, 127 match a published ID. Use `--pilot` to isolate these comparisons and `--mechanic effect` to isolate raw structured effects. They can describe the same rule, so do not sum both counts.

| Pilot | Expected result at this revision | Evidence and limits |
| --- | --- | --- |
| Action points | All 78 classes found across three target names. Bases 5, 6 and 7 occur 6, 67 and 5 times. | Strong Hero, Core PDF pp. 21–22. Knight, Fallout PDF p. 23. Swindler, Future PDF pp. 30–31. Ten awards omit explicit timing, including two using grant. |
| Hit points | All 78 classes plus eight supporting records. Six recovery examples include the two distinct Second Wind entries. | Core PDF pp. 26, 40–42 and 143, CORE-04 and CORE-22. Future PDF p. 208. Nine text awards omit a minimum. Mecha Jockey has only a Hit Die in its structured progression evidence, Future PDF pp. 173–174. |
| Skill bonuses | Nine bonuses from eight selected records. Five Repair modifiers share a type with different qualifying conditions. | Core PDF pp. 49, 179, Apocalypse PDF pp. 62–63 and Fallout PDF pp. 23, 25–26. Compare Techie and Salvager at class level 7. The bonuses are +4 and +3 respectively for qualifying repairs. Keep the highest applicable competence bonus. |
| Bonus feats | 76 class lists and 70 grant records, including 58 named Bonus Feat. Count class lists separately from grants. | Dogfighter starts at level 1, Future PDF pp. 18–20. Peacekeeper inherits its progression, Fallout PDF p. 43. Six records across Mecha Jockey, Flying Ace and Gangster leave prerequisites unclear. Keep prose lists intact. |
| Darkvision | Four source entries, with two exact campaign matches. CORE-46 applies only to the spell. | Core PDF pp. 343 and 366. Future PDF pp. 28 and 205. The spell, power, class feature and mutation remain distinct. |

## Review decisions

The [review overlay](../packages/compendium/analysis/review.js) records the 26 resolved gaps across 15 records. Use `--reviewed --json` for the original gap and decision basis. Use `--uncertain` for outstanding extractor warnings. Zero warnings does not establish completeness. This review used existing extracts and decisions, without rereading every PDF.

- The ten action-point awards use new total character level and add to unspent points. Core PDF pp. 40–41, Apocalypse PDF pp. 84–85 and 95–96, [campaign awards](fallout-ruleset.md#L196).
- The ten HP entries use the class die plus Constitution modifier with a minimum gain of 1. Only initial character level maximizes the die. Core PDF pp. 40–42 and Future PDF pp. 173–174.
- The six class and grant entries for Mecha Jockey, Flying Ace and Gangster require normal prerequisites. Core PDF pp. 77–78, Future PDF p. 174, Past PDF pp. 82–83.

## Player navigation

In the Rules compendium, open a rule and follow **Related rules**. For example, filter to Talent, search for Second Wind, then follow Tough Hero. **Back to previous rule** retraces the visit. **Back to results** restores the original search, filter, page and focus. [Navigation links](../packages/compendium/related-rules.js) use published IDs, class ownership and curated guides only. The 963 rules have 1,050 two-way connections at this revision. A related entry can have a different applicability restriction.

## Campaign and engineering boundaries

- Source kind and choices describe the original record. Campaign publications are joined by exact ID only. A derived entry can have another ID. `--published` checks for a match, and eligibility still depends on campaign rules and the character.
- `--ruling` matches only decisions explicitly attached to the selected facts. Publication rulings may concern other parts of the record. Check the [adjudication log](rules-adjudication-questions.md) and [campaign rules](fallout-ruleset.md) before recommending a change.
- The Node-only index uses [progression](../packages/compendium/analysis/progression.js) and [bonus feat](../packages/compendium/analysis/bonus-feats.js) extractors plus reviewed [annotations](../packages/compendium/analysis/annotations.js) and a [skill sample](../packages/compendium/analysis/skill-bonuses.json). A source ID and dot path locate the evidence. A campaign-only annotation such as Herbal Master identifies the decision that supplies the missing procedure.
- Keep imports out of browser and character calculation modules. Run `npm test -- compendium-analysis.test.js` for focused checks and `npm test` for regressions. When expanding coverage, review changed counts, missing evidence paths and relationships before updating the baseline.
