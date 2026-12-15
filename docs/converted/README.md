# Rules PDF conversion status

The seven rules PDFs contain 1,015 physical pages. The character record sheet is a UI reference and is excluded from this conversion. Full source review and rules modeling are in progress.

Use physical PDF page numbers to find the source. Reviewed extracts also give printed page numbers where available. Core takes precedence in cross-source conflicts, and specific rules take precedence over general rules. Conflicts between supplements without established priority require a campaign decision.

## Source coverage

The six draft filenames below refer to the local archive at `../D20 Modern Fallout/OCR Drafts/`, relative to the repository root. The reviewed extracts remain in this directory.

| Source PDF | Pages | Page-indexed Markdown | Reviewed material |
| --- | ---: | --- | --- |
| D20 Modern - Core Rulebook.pdf | 398 | OCR draft `core-rulebook.md` | [Character generation](core-character-generation.md), [vital statistics](core-vital-statistics.md), [basic class progression](core-basic-class-tables.md), [occupations](core-occupations.md), [skills table](core-skill-table.md), [PDF page 10](core-pdf-page-010.md), and the [approved pilot](../rules-pilot.md) |
| D20 Future.pdf | 226 | OCR draft `d20-future.md` | [Starting occupations](future-starting-occupations-reviewed.md) and [PDF page 16](d20-future-pdf-page-016.md), including its sidebar and Urban Tracking tables |
| D20 Modern - D20 Future Tech.pdf | 98 | OCR draft `d20-future-tech.md` | [Progress-level armor tables and item effects](future-tech-armor.md) |
| D20 Modern - Past.pdf | 101 | OCR draft `d20-modern-past.md` | [Armor Table 2-11](past-armor.md) |
| d20_Apocalypse.pdf | 96 | Text-layer draft `d20-apocalypse.md` | Four class progression tables on PDF pages 61, 62, 84 and 95 |
| Fallout d20 Rules.pdf | 93 | OCR draft `fallout-d20-rules.md` | [Player traits](fallout-player-traits.md) on PDF pages 15–16 and [drug conflicts](fallout-rules-conflicts.md) on pages 52–53 |
| drugs.pdf | 3 | [Reviewed player rules](drugs.md) | All three pages and the approved Fallout chem expansion. [Validated JSON](../../rules/converted/drugs.json) |

A page heading confirms that the extraction visited that physical page. Drafts still need source comparison for reading order, tables, footnotes, sidebars, and OCR errors such as lost minus signs and misread dice. Some draft map pages use a title and source locator, and selected setting equipment passages use game statistics or source references.

## Core PDF review

Pages below were compared with the rendered Core rulebook. Ranges give the physical PDF pages consulted. A range can contain section boundaries, previews or material reviewed in an adjacent file. The individual extracts and JSON scope fields describe the coverage.

| PDF pages | Reviewed Markdown | Rules JSON |
| --- | --- | --- |
| 5–9 | [Introduction and basic checks](core-introduction-basics.md) | See related rules in the extract |
| 11–15 | [Introduction and character creation](core-introduction-reviewed.md) | See related rules in the extract |
| 16–19 | [Ability scores and class foundations](core-ability-foundations.md) | [JSON](../../rules/converted/core-ability-foundations.json) |
| 20–22 | [Class rule conventions and Strong Hero](core-class-rules-strong.md) | See related rules in the extract |
| 22–32 | [Basic class features and talents](core-basic-class-features.md) | [JSON](../../rules/converted/core-basic-class-features.json) |
| 36–39 | [Character resources](core-character-resources.md) | [JSON](../../rules/converted/core-character-resources.json) |
| 40–42 | [Advancement and multiclassing](core-advancement-multiclass.md) | [JSON](../../rules/converted/core-advancement-multiclass.json) |
| 43–56 | [Skills, part 1](core-skills-part-1.md) | [JSON](../../rules/converted/core-skills-part-1.json) |
| 57–66 | [Skills, part 2](core-skills-part-2.md) | [JSON](../../rules/converted/core-skills-part-2.json) |
| 67–76 | [Skills, part 3](core-skills-part-3.md) | [JSON](../../rules/converted/core-skills-part-3.json) |
| 77–83 | [Feat overview and first feat descriptions](core-feats-part-1.md) | [JSON](../../rules/converted/core-feats-part-1.json) |
| 83–90 | [Later feat descriptions](core-feats-part-2.md) | [JSON](../../rules/converted/core-feats-part-2.json) |
| 91–95 | [Equipment purchasing and requisition](core-equipment-purchasing.md) | [JSON](../../rules/converted/core-equipment-purchasing.json) |
| 96–101 | [Concealment and ranged equipment](core-equipment-part-2.md) | [JSON](../../rules/converted/core-equipment-part-2.json) |
| 102–110 | [Ammunition, explosives, melee, and improvised weapons](core-equipment-part-3.md) | [JSON](../../rules/converted/core-equipment-part-3.json) |
| 111–114 | [Armor and general equipment](core-general-equipment.md) | [JSON](../../rules/converted/core-general-equipment.json) |
| 115–121 | [General equipment descriptions](core-equipment-descriptions.md) | [JSON](../../rules/converted/core-equipment-descriptions.json) |
| 122–128 | [Carrying capacity and vehicles](core-equipment-capacity-vehicles.md) | [JSON](../../rules/converted/core-equipment-capacity-vehicles.json) |
| 129–134 | [Combat sequence and statistics](core-combat-basics.md) | [JSON](../../rules/converted/core-combat-basics.json) |
| 135–138 | [Actions and attacks](core-combat-actions.md) | [JSON](../../rules/converted/core-combat-actions.json) |
| 139–148 | [Full attacks, injury, and combat modifiers](core-combat-part-3.md) | [JSON](../../rules/converted/core-combat-part-3.json) |
| 149–152 | [Special attacks and objects](core-special-attacks-objects.md) | [JSON](../../rules/converted/core-special-attacks-objects.json) |
| 153–156 | [Maneuvers, grappling, and vehicle scale](core-maneuvers-vehicle-scale.md) | [JSON](../../rules/converted/core-maneuvers-vehicle-scale.json) |
| 157–164 | [Vehicle movement and combat](core-vehicle-combat.md) | [JSON](../../rules/converted/core-vehicle-combat.json) |
| 165–172 | [Advanced class rules, Soldier through Infiltrator](core-advanced-classes-part-1.md) | [JSON](../../rules/converted/core-advanced-classes-part-1.json) |
| 172–178 | [Daredevil through Field Scientist](core-advanced-classes-part-2.md) | [JSON](../../rules/converted/core-advanced-classes-part-2.json) |
| 178–180 | [Techie](core-techie.md) | [JSON](../../rules/converted/core-techie.json) |
| 181–184 | [Field Medic and Investigator](core-advanced-classes-part-3.md) | [JSON](../../rules/converted/core-advanced-classes-part-3.json) |
| 184–188 | [Personality and Negotiator](core-advanced-classes-part-4.md) | [JSON](../../rules/converted/core-advanced-classes-part-4.json) |

## Core player-facing review after Chapter Six

This pass covers rules that apply to player characters, including player choices and effects they suffer or can resist. The source pages include GM guidance and creature and ordinary character entries outside that scope.

| Physical PDF pages | Reviewed Markdown | Rules JSON |
| --- | --- | --- |
| 189–216 | [Player rewards and hazards](core-player-hazards.md) | [JSON](../../rules/converted/core-player-hazards.json) |
| 227–231, 248–252, 264–265, 269 | [Player options from Friends and Foes](core-player-friends-and-foes.md) | [JSON](../../rules/converted/core-player-friends-and-foes.json) |
| 285–328 | [Player campaign options](core-player-campaign-options.md) | [JSON](../../rules/converted/core-player-campaign-options.json) |
| 329–337, 361–363 | [Player FX procedures](core-player-fx-procedures.md) | [JSON](../../rules/converted/core-player-fx-procedures.json) |
| 338–339, 364 | [Class spell and power lists](core-player-fx-class-lists.md) | [JSON](../../rules/converted/core-player-fx-class-lists.json) |
| 339–346 | [Early player spells](core-player-fx-spells-part-1.md) | [JSON](../../rules/converted/core-player-fx-spells-part-1.json) |
| 346–351 | [Middle player spells](core-player-fx-spells-middle.md) | [JSON](../../rules/converted/core-player-fx-spells-middle.json) |
| 351–361 | [Later player spells](core-player-fx-spells-later.md) | [JSON](../../rules/converted/core-player-fx-spells-later.json) |
| 365–373 | [Player psionic powers](core-player-fx-powers.md) | [JSON](../../rules/converted/core-player-fx-powers.json) |
| 373–380 | [Player FX items](core-player-fx-items.md) | [JSON](../../rules/converted/core-player-fx-items.json) |
| 389–393 | [Web enhancement equipment](core-web-equipment.md) | [JSON](../../rules/converted/core-web-equipment.json) |
| 393–395 | [Web enhancement spells](core-player-web-enhancement-spells.md) | [JSON](../../rules/converted/core-player-web-enhancement-spells.json) |
| 395–396 | [Web enhancement radiation](core-player-web-enhancement-radiation.md) | [JSON](../../rules/converted/core-player-web-enhancement-radiation.json) |
| 397–398 | [Web enhancement Craft rules](core-player-web-enhancement-craft.md) | [JSON](../../rules/converted/core-player-web-enhancement-craft.json) |

The [adjudication questions](../rules-adjudication-questions.md) are collected for the session after conversion. The source review order is Core, Fallout, Future and Future Tech.

## Fallout player-facing review

The following extracts follow the physical pages of *Fallout d20 Rules*. They preserve the supplement’s reported mechanics and identify conflicts with Core for the adjudication session.

| PDF pages | Reviewed Markdown | Rules JSON |
| --- | --- | --- |
| 1–14 | [Setting, character creation, playable species and origins](fallout-character-creation.md) | [JSON](../../rules/converted/fallout-character-creation.json) |
| 15–16 | [Player traits](fallout-player-traits.md) | [Earlier traits](../../rules/converted/fallout-traits.json), [remaining traits](../../rules/converted/fallout-player-traits.json) |
| 17–45 | [Perks, talents, skills and classes](fallout-player-perks-classes.md) | [JSON](../../rules/converted/fallout-player-perks-classes.json) |
| 46–47, 91 | [Combat, radiation and the combat summary](fallout-player-combat.md) | [JSON](../../rules/converted/fallout-player-combat.json) |
| 48–79 | [Equipment catalogue, drugs and printed tables](fallout-player-equipment.md) | [JSON](../../rules/converted/fallout-player-equipment.json) |
| 72–79 | [Armor modification and vehicle rules](fallout-armor-vehicle-rules.md) | [JSON](../../rules/converted/fallout-armor-vehicle-rules.json) |
| 80–90 | [Player hazards and counterplay from the Bestiary](fallout-bestiary-player-effects.md) | [JSON](../../rules/converted/fallout-bestiary-player-effects.json) |
| 92–93 | [Character sheet field reference](fallout-character-sheet-reference.md) | [JSON](../../rules/converted/fallout-character-sheet-reference.json) |

The Bestiary review covers outcomes that directly affect heroes. See the [adjudication questions](../rules-adjudication-questions.md) for unclear or conflicting values.

## Future and Future Tech player-facing review

| Source | Physical PDF pages reviewed in this pass | Markdown | Rules JSON |
| --- | --- | --- | --- |
| Future | 5–8 | [Progress levels and purchasing](future-player-progress-levels.md) | [JSON](../../rules/converted/future-player-progress-levels.json) |
| Future | 9–16 | [Starting character options](future-player-opening.md) | [JSON](../../rules/converted/future-player-opening.json) |
| Future | 17–26, through Explorer | [First five advanced classes](future-player-classes-part-1.md) | [JSON](../../rules/converted/future-player-classes-part-1.json) |
| Future Tech | 5–15 | [Gadgets and opening personal gear](future-tech-player-opening.md) | [JSON](../../rules/converted/future-tech-player-opening.json) |
| Future Tech | 16–19, before Progress Level 7 Gear | [Fusion Age equipment](future-tech-player-fusion-equipment.md) | [JSON](../../rules/converted/future-tech-player-fusion-equipment.json) |
| Future | 26–36, Field Officer through Xenophile | [Remaining advanced classes and loyalty table](future-player-classes-part-2.md) | [JSON](../../rules/converted/future-player-classes-part-2.json) |
| Future | 37–58 | [Player campaign options](future-player-campaigns.md) | [JSON](../../rules/converted/future-player-campaigns.json) |
| Future Tech | 19–32, starting at Progress Level 7 Gear | [Progress Levels 7–9 gear and equipment packages](future-tech-player-advanced-gear.md) | [JSON](../../rules/converted/future-tech-player-advanced-gear.json) |
| Future Tech | 33–39, through System Patrol Craft | [Starship design and component allowances](future-tech-player-starship-design.md) | [JSON](../../rules/converted/future-tech-player-starship-design.json) |
| Future Tech | 39–41, through Restore Shields | [Starship maneuvers and expanded crew actions](future-tech-player-starship-maneuvers.md) | [JSON](../../rules/converted/future-tech-player-starship-maneuvers.json) |
| Future Tech | 41–42, through Warpdrive | [Starship engine modifications](future-tech-player-starship-engines.md) | [JSON](../../rules/converted/future-tech-player-starship-engines.json) |
| Future | 59–64, before Progress Level 5 Gear | [Gear rules and universal gadgets](future-player-gear-gadgets.md) | [JSON](../../rules/converted/future-player-gear-gadgets.json) |
| Future | 64–72, Progress Levels 5–6 | [Information and Fusion Age gear](future-player-gear-pl5-6.md) | [JSON](../../rules/converted/future-player-gear-pl5-6.json) |
| Future | 73–80, Progress Levels 7–8 | [Gravity and Energy Age gear](future-player-gear-pl7-8.md) | [JSON](../../rules/converted/future-player-gear-pl7-8.json) |
| Future Tech | 42–44, Starship Defense Systems through Blink Cannons | [Starship defense, sensors, software and weapons](future-tech-player-starship-systems.md) | [JSON](../../rules/converted/future-tech-player-starship-systems.json) |
| Future Tech | 44–54, Starships through engineered templates | [Base starships, stations and templates](future-tech-player-starships-templates.md) | [JSON](../../rules/converted/future-tech-player-starships-templates.json) |
| Future | 81–86 | [Environmental hazards and gravity](future-player-environments.md) | [JSON](../../rules/converted/future-player-environments.json) |
| Future Tech | 55–62 | [Communications, security, services and travel](future-tech-player-systems.md) | [JSON](../../rules/converted/future-tech-player-systems.json) |
| Future | 87–98 | [Scientific Engineering player rules](future-player-scientific-engineering.md) | [JSON](../../rules/converted/future-player-scientific-engineering.json) |
| Future Tech | 63–67, before New Mecha Base Models | [Mecha combat, copilots and Walking Tanks](future-tech-player-mecha-combat.md) | [JSON](../../rules/converted/future-tech-player-mecha-combat.json) |
| Future Tech | 67–72, through Photonic Antiplasma Armor | [Mecha models, modifications and armor](future-tech-player-mecha-models.md) | [JSON](../../rules/converted/future-tech-player-mecha-models.json) |
| Future Tech | 72–82, Mecha Movement Systems through Final Judge | [Mecha equipment and sample builds](future-tech-player-mecha-equipment.md) | [JSON](../../rules/converted/future-tech-player-mecha-equipment.json) |
| Future | 99–108 | [Traveler Science](future-player-traveler-science.md) | [JSON](../../rules/converted/future-player-traveler-science.json) |
| Future | 109–120, before ultralight subtypes | [Starship combat and maneuvers](future-player-starship-combat.md) | [JSON](../../rules/converted/future-player-starship-combat.json) |
| Future | 120–132, through Katana-Class | [Starship profiles and subtypes](future-player-starship-profiles.md) | [JSON](../../rules/converted/future-player-starship-profiles.json) |
| Future | 132–146 | [Starship engines, systems and equipment](future-player-starship-systems.md) | [JSON](../../rules/converted/future-player-starship-systems.json) |
| Future | 147–152 | [Vehicles](future-player-vehicles.md) | [JSON](../../rules/converted/future-player-vehicles.json) |
| Future | 153–174 | [Mecha](future-player-mecha.md) | [JSON](../../rules/converted/future-player-mecha.json) |
| Future | 175–192 | [Robot heroes, frames and equipment](future-player-robotics.md) | [JSON](../../rules/converted/future-player-robotics.json) |
| Future | 193–200 | [Cybernetics](future-player-cybernetics.md) | [JSON](../../rules/converted/future-player-cybernetics.json) |
| Future | 201–210 | [Mutations](future-player-mutations.md) | [JSON](../../rules/converted/future-player-mutations.json) |
| Future | 211–224 | [Playable species and xenobiology](future-player-xenobiology.md) | [JSON](../../rules/converted/future-player-xenobiology.json) |
| Future Tech | 83–92 | [Robot heroes, feats and configurations](future-tech-player-robotics.md) | [JSON](../../rules/converted/future-tech-player-robotics.json) |
| Future Tech | 93–97 | [Combat options](future-tech-player-combat.md) | [JSON](../../rules/converted/future-tech-player-combat.json) |

Player-facing review reaches the end of both books. Future ends its rules on PDF 224, followed by a rewards advertisement and back cover on PDF 225–226. Future Tech ends its rules on PDF 97, which also includes author biographies, followed by the back cover on PDF 98.

### Physical page ranges by chapter

| Source | Sections |
| --- | --- |
| Future | Characters 9–36, Campaigns 37–58, Gear 59–80, Environments 81–86, Scientific Engineering 87–98, Traveler Science 99–108, Starships 109–146, Vehicles 147–152, Mecha 153–174, Robotics 175–192, Cybernetics 193–200, Mutations 201–210, Xenobiology 211–224 |
| Future Tech | Personal Gear 7–32, Starships 33–54, Systems 55–62, Mecha 63–82, Robotics and Cybernetics 83–92, Combat 93–97 |

Campaigns, Systems, and Xenobiology mix player rules with setting and GM material. The player scope includes selectable species, class and faction options, equipment, player-operated systems, and hazards that directly affect heroes.

## Apocalypse player-facing review

Atomic Sunrise and Plague World are the selected campaign models for Fallout. Shared player-facing rules from Chapters 1–3 are eligible for review. Chapter 4, Earth Inherited, spans physical PDF pages 64–75 and is excluded. Model-specific rules apply when their model is selected.

| Physical PDF pages | Reviewed rules | Rules JSON |
| --- | --- | --- |
| 5–15 | [Shared campaign foundations](apocalypse-player-campaign-foundations.md) | [JSON](../../rules/converted/apocalypse-player-campaign-foundations.json) |
| 16–24 | [Ruins, scavenging, trade and reliability](apocalypse-player-ruins-trade.md) | [JSON](../../rules/converted/apocalypse-player-ruins-trade.json) |
| 24–39 | [Equipment, vehicles and mounted combat](apocalypse-player-equipment-travel.md) | [JSON](../../rules/converted/apocalypse-player-equipment-travel.json) |
| 39–55 | [Environmental hazards, mutations and illness](apocalypse-player-hazards-mutations.md) | [JSON](../../rules/converted/apocalypse-player-hazards-mutations.json) |
| 56–63 | [Character options and advanced classes](apocalypse-player-characters.md) | [JSON](../../rules/converted/apocalypse-player-characters.json) |
| 76–85 | [Atomic Sunrise](apocalypse-player-atomic-sunrise.md) | [JSON](../../rules/converted/apocalypse-player-atomic-sunrise.json) |
| 86–96 | [Plague World](apocalypse-player-plague-world.md) | [JSON](../../rules/converted/apocalypse-player-plague-world.json) |

The [class progression bundle](../../rules/converted/apocalypse-class-tables.json) supplies the four printed advancement tables referenced by the class rules. The [adjudication tracker](../rules-adjudication-questions.md) records remaining Fallout applicability decisions.

## Past player-facing review

Historical occupations, skills, equipment, vehicles and class options are available for Fallout review. Technology-era restrictions apply when the relevant equipment or campaign profile is active. Supernatural classes, psionics, spells and pulp gadgets require campaign approval. The historical settings supply context for portable player rules.

| Physical PDF pages | Reviewed rules | Rules JSON |
| --- | --- | --- |
| 5–20 before Equipment, and 35–36 from Explorer | [Occupations, historical skills and feats, and Explorer](past-player-options.md) | [JSON](../../rules/converted/past-player-options.json) |
| 20–35, Equipment through Winds | [Equipment, vehicles and sailing](past-player-equipment-travel.md) | [JSON](../../rules/converted/past-player-equipment-travel.json) |
| 37–60 | [Age of Adventure player options](past-player-age-options.md) | [JSON](../../rules/converted/past-player-age-options.json) |
| 61–76 | [Shadow Stalkers player options](past-player-shadow-options.md) | [JSON](../../rules/converted/past-player-shadow-options.json) |
| 77–97 | [Pulp Heroes and optional FX](past-player-pulp.md) | [JSON](../../rules/converted/past-player-pulp.json) |

Player rules end on physical PDF 97. PDF 98 is the cover and 99–101 are bibliography pages.

The [reviewed armor extract](past-armor.md) and its [JSON](../../rules/converted/past-armor.json) retain Table 2-11. The [adjudication tracker](../rules-adjudication-questions.md) records applicability and source conflicts.

## Validated rules

The [JSON Schema](../../rules/converted/rules.schema.json) applies to the new files below. The pilot retains its own schema version. A file can pass schema validation and still cover only part of its PDF. Each new bundle declares its scope in `coverage`.

| Source | Validated JSON bundles |
| --- | --- |
| Core | [Character generation](../../rules/converted/core-character-generation.json), [vital statistics](../../rules/converted/core-vital-statistics.json), [basic class progression](../../rules/converted/core-basic-class-tables.json), [occupations](../../rules/converted/core-occupations.json), [skills table](../../rules/converted/core-skill-table.json) |
| Future | [Starting occupations](../../rules/converted/future-starting-occupations.json), [PDF page 16](../../rules/converted/future-page-016.json) |
| Future Tech | [Armor tables and item effects](../../rules/converted/future-tech-armor.json) |
| Past | [Armor](../../rules/converted/past-armor.json) |
| Apocalypse | [Class progression tables](../../rules/converted/apocalypse-class-tables.json) |
| Fallout | [Earlier traits](../../rules/converted/fallout-traits.json), [player traits](../../rules/converted/fallout-player-traits.json) |
| Drugs | [Drug effects, crafting and laboratory conditions](../../rules/converted/drugs.json) |

Table rows retain source values, including the Fast Hero’s printed +5 Defense at 7th level and the skills table’s Dedicated Hero Knowledge (art) entry. The Dedicated Hero class description on PDF page 28 also lists Knowledge (art). Effect records express signed contributions and keep contextual decisions visible. The app’s character sheet has no dependency on these files.
