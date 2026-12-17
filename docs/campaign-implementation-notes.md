# Campaign implementation notes

See the [2277 campaign rules](fallout-ruleset.md) for decisions affecting play.

## Structured data to reconcile

| Area | Implementation risk |
| --- | --- |
| Source precedence and access | The converted bundles contain source values alongside campaign values. The initial equipment catalog publishes a limited set of approved longarms and chems with stock sources separate from PL. The wider compendium still needs campaign overrides and eligibility for selectable, progression-gated, NPC-only, and reference-only content. [Compendium package](../packages/compendium/README.md) |
| Basic classes, feats, and combat | Converted records still include Fast Hero level-7 Defense +5, Linguist's extra Intelligence modifier, Combat Martial Arts with only BAB +1, and the original two-weapon feat text. Fallout combat also retains the printed prone attack bonus and longarm distance penalty. Apply CORE-02, CORE-05, CORE-13, CORE-21 and FALLOUT-14 to campaign-active records before importing them. [Class features](../rules/converted/core-basic-class-features.json) · [Core feats](../rules/converted/core-feats-part-1.json) · [Fallout combat](../rules/converted/fallout-player-combat.json) |
| Advanced classes and Fallout features | Both source Explorer records are named Explorer. Keep their IDs distinct, expose the approved campaign names, and apply the approved Expedition Explorer progression and feat filters. Salvager Defense and Reputation also need campaign progression values. Fallout traits, Rule Through Fear, Herbal Master, native Deathclaw literacy, and the radscorpion squeeze still have pre-adjudication or incomplete source records. Use the approved rulings when defining active effects. [Adjudication log](rules-adjudication-questions.md) · [Fallout traits](../rules/converted/fallout-player-traits.json) · [Fallout classes](../rules/converted/fallout-player-perks-classes.json) · [Bestiary effects](../rules/converted/fallout-bestiary-player-effects.json) |
| Chem effect ownership | Resolve in-game deadlines manually in Overview. Each Voodoo Plus dose has its own 30-minute timer and one-hour crash. Across active Voodoo and Voodoo Plus doses, use the highest bonus to each statistic and the highest remaining temporary HP. Spending these points reduces all overlapping Voodoo pools so the same protection cannot be spent twice. *Drugs in the Wasteland*, PDF p. 2, and campaign repeat-use ruling. [Chem records](../rules/converted/drugs.json) |

Campaign setup also needs the GM to supply actual faction permission and stock, site conditions, and progression milestones for psionics. The rules specify how those inputs affect play.
