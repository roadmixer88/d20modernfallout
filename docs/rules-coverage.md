# Rules coverage matrix

This index maps the 2277 compendium to the sheet. Counts describe passages, not individual rules or a percentage of correctness. A single passage can contain several exceptions. Only a passing named scenario earns **tested** status in the [local report](../reports/rules-coverage.csv) after `npm run verify`.

**Partial** identifies a related implementation and test suite. **Manual** means a player tracks the result. **GM** requires adjudication. **Reference only** covers material outside the sheet workflow. **Unimplemented** indicates a known missing behavior. **Unverified** needs further review. Section classifications inherit from the nearest mapped heading. They are triage notes and do not establish campaign rulings.

See the [review backlog](rules-backlog.md), [campaign decisions](rules-adjudication-questions.md) and [verification workflow](../README.md#rules-regression-workflow). Regenerate this index with `npm run coverage:update`.

## Rendered guides

| Guide | Passages | partial | manual | GM | reference only | unimplemented | unverified | Scenarios |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [campaign](/compendium/guide-campaign.html) · Campaign selection and permissions | 182 | 39 | 0 | 75 | 68 | 0 | 0 | 2 |
| [characters](/compendium/guide-characters.html) · Create, save and reload | 568 | 414 | 46 | 46 | 62 | 0 | 0 | 9 |
| [advancement](/compendium/guide-advancement.html) · Progression and level review | 152 | 88 | 0 | 64 | 0 | 0 | 0 | 7 |
| [classes](/compendium/guide-classes.html) · Class entry, awards and activations | 2019 | 1220 | 64 | 22 | 713 | 0 | 0 | 22 |
| [skills](/compendium/guide-skills.html) · Skill list, quick skills and checks | 775 | 563 | 50 | 162 | 0 | 0 | 0 | 3 |
| [feats](/compendium/guide-feats.html) · Creation, advancement and feat effects | 564 | 437 | 60 | 21 | 46 | 0 | 0 | 38 |
| [combat](/compendium/guide-combat.html) · Combat, Overview and round tracking | 332 | 186 | 65 | 80 | 1 | 0 | 0 | 15 |
| [weapons](/compendium/guide-weapons.html) · Gear, attacks and full attacks | 877 | 478 | 252 | 120 | 27 | 0 | 0 | 36 |
| [equipment](/compendium/guide-equipment.html) · Catalog, inventory and use | 1112 | 73 | 664 | 375 | 0 | 0 | 0 | 1 |
| [armor](/compendium/guide-armor.html) · Gear, Defense, hazard saves and damage | 219 | 53 | 66 | 66 | 34 | 0 | 0 | 12 |
| [trade](/compendium/guide-trade.html) · Barter, Wealth and negotiation | 228 | 22 | 159 | 47 | 0 | 0 | 0 | 0 |
| [health](/compendium/guide-health.html) · Exposure, conditions, treatment and recovery | 385 | 243 | 51 | 90 | 1 | 0 | 0 | 20 |
| [mutations](/compendium/guide-mutations.html) · Eligibility, purchases, exchanges and effects | 440 | 255 | 153 | 21 | 11 | 0 | 0 | 6 |
| [vehicles](/compendium/guide-vehicles.html) · Onboard actions and chases | 651 | 31 | 526 | 94 | 0 | 0 | 0 | 2 |
| [machines](/compendium/guide-machines.html) · Implants, robots and mecha | 1223 | 0 | 703 | 346 | 174 | 0 | 0 | 0 |
| [space](/compendium/guide-space.html) · Starships and encounters | 2231 | 0 | 1154 | 1077 | 0 | 0 | 0 | 0 |
| [magic](/compendium/guide-magic.html) · Reference in 2277 | 542 | 0 | 0 | 0 | 542 | 0 | 0 | 0 |

## Individual passage reviews

The review started with 566 unclassified passages at `0e5875b`. Four outdated notes were incorporated into existing class descriptions. Three fragments of a Tri-staff table became one row. The [review report](../reports/reviewed-passages.csv) combines those 560 current passages with [later reviews](../scripts/review-inherited.js). The [remaining queue](../reports/inherited-passages.csv) contains only passages that still inherit a heading classification. These decisions take priority over inherited headings.

| Guide | Reviewed | partial | manual | GM | reference only | unimplemented | unverified |
|---|---:|---:|---:|---:|---:|---:|---:|
| advancement | 24 | 24 | 0 | 0 | 0 | 0 | 0 |
| armor | 27 | 16 | 0 | 1 | 10 | 0 | 0 |
| campaign | 37 | 6 | 0 | 6 | 25 | 0 | 0 |
| characters | 24 | 20 | 0 | 1 | 3 | 0 | 0 |
| classes | 306 | 27 | 0 | 4 | 275 | 0 | 0 |
| combat | 13 | 12 | 0 | 0 | 1 | 0 | 0 |
| feats | 97 | 51 | 0 | 0 | 46 | 0 | 0 |
| health | 15 | 14 | 0 | 0 | 1 | 0 | 0 |
| weapons | 98 | 66 | 0 | 5 | 27 | 0 | 0 |
| Total | 641 | 236 | 0 | 17 | 388 | 0 | 0 |

## Evidence for partially automated passages

Each of these 236 passages names the scenarios that must pass in a fresh verification run. Match the IDs below to the [scenario table](#named-regression-scenarios). The CSV reports their result in **Scenario evidence** and keeps **Status** partial so manual steps and external decisions stay visible.

| Passage | Supported workflow and limits | Required scenarios |
|---|---|---|
| [advancement#check-xp-and-level-benefits/1](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Confirm the award and complete advancement before another level (Core p. 40). | xp-cap xp-apply |
| [advancement#check-xp-and-level-benefits/2](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/3](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/4](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/5](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/6](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/7](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/8](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/9](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/10](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/11](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/12](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/13](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/14](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/15](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/16](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/17](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/18](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/19](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/20](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/21](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/22](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/23](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [advancement#check-xp-and-level-benefits/24](/compendium/guide-advancement.html#check-xp-and-level-benefits) | Use effective level for XP and actual level for ranks, feats and increases. Confirm choices on advancement (Core pp. 19, 40–42, Fallout p. 6). | xp-benefits xp-apply |
| [armor#armor-and-protective-equipment/1](/compendium/guide-armor.html#armor-and-protective-equipment) | Plan pieces, quality, penalties and caps. Record completed suits and apply effects manually (Fallout pp. 75–77, FALLOUT-16, FALLOUT-57) | scratch-armor |
| [armor#armor-and-protective-equipment/2](/compendium/guide-armor.html#armor-and-protective-equipment) | Check PL 4, 5 and 6 suit profiles in Gear. Local supply, faction access and manufacturing remain GM decisions (Fallout pp. 74–75, campaign availability) | armor-supply prototype-armor |
| [armor#armor-and-protective-equipment/3](/compendium/guide-armor.html#armor-and-protective-equipment) | Check PL 4, 5 and 6 suit profiles in Gear. Local supply, faction access and manufacturing remain GM decisions (Fallout pp. 74–75, campaign availability) | armor-supply prototype-armor |
| [armor#armor-and-protective-equipment/4](/compendium/guide-armor.html#armor-and-protective-equipment) | Check PL 4, 5 and 6 suit profiles in Gear. Local supply, faction access and manufacturing remain GM decisions (Fallout pp. 74–75, campaign availability) | armor-supply prototype-armor |
| [armor#armor-and-protective-equipment/5](/compendium/guide-armor.html#armor-and-protective-equipment) | Check PL 4, 5 and 6 suit profiles in Gear. Local supply, faction access and manufacturing remain GM decisions (Fallout pp. 74–75, campaign availability) | armor-supply prototype-armor |
| [armor#armor-and-protective-equipment/6](/compendium/guide-armor.html#armor-and-protective-equipment) | Check PL 4, 5 and 6 suit profiles in Gear. Local supply, faction access and manufacturing remain GM decisions (Fallout pp. 74–75, campaign availability) | armor-supply prototype-armor |
| [armor#armor-and-protective-equipment/8](/compendium/guide-armor.html#armor-and-protective-equipment) | Fit matching helmets per suit and apply +5 to the two protected hazards. Record spare parts separately (Fallout pp. 73–75) | armor-supply helmet |
| [armor#armor/1](/compendium/guide-armor.html#armor) | Record eight historical suits. Confirm acquisition and nonstandard speed limits (Past p. 28) | historical-armor |
| [armor#improvised-shield/1](/compendium/guide-armor.html#improvised-shield) | Hold a shield and stack Defense and armor penalty. GM confirms proficiency and players confirm free hands (Apocalypse p. 27, APOCALYPSE-14) | shield-defense shield-hand |
| [armor#silent-suit/1](/compendium/guide-armor.html#silent-suit) | Apply the approved Silent suit equipment bonus while worn. GM controls access (Future p. 75) | silent-suit |
| [armor#space-combat-suit/1](/compendium/guide-armor.html#space-combat-suit) | Apply Powered proficiency. Resolve seal, communications and zero-gravity maneuvering at the table (Future p. 75, FUTURE-43) | space-suit |
| [armor#space-combat-suit/2](/compendium/guide-armor.html#space-combat-suit) | Apply Powered proficiency. Resolve seal, communications and zero-gravity maneuvering at the table (Future p. 75, FUTURE-43) | space-suit |
| [armor#chameleonic-surface/1](/compendium/guide-armor.html#chameleonic-surface) | Apply the highest Hide bonus once. Confirm prototype access and seal (Future p. 75, FUTURE-39) | armor-gadgets |
| [armor#chameleonic-surface/2](/compendium/guide-armor.html#chameleonic-surface) | Apply the highest Hide bonus once. Confirm prototype access and seal (Future p. 75, FUTURE-39) | armor-gadgets |
| [armor#chameleonic-surface/3](/compendium/guide-armor.html#chameleonic-surface) | Apply the highest Hide bonus once. Confirm prototype access and seal (Future p. 75, FUTURE-39) | armor-gadgets |
| [armor#gravlight-systems/1](/compendium/guide-armor.html#gravlight-systems) | Adjust approved PL 7 suits and cap movement at base speed. Settle costs separately (Future Tech p. 22) | armor-gadgets |
| [campaign#reputation/1](/compendium/guide-campaign.html#reputation) | GM decides recognition eligibility, observer modifier and circumstances (Core pp. 38–39). | recognition |
| [campaign#reputation/2](/compendium/guide-campaign.html#reputation) | Apply the displayed modifier to this observer and encounter only (Core pp. 38–39). | recognition |
| [campaign#reputation-check-modifiers/1](/compendium/guide-campaign.html#reputation-check-modifiers) | GM decides recognition eligibility, observer modifier and circumstances (Core pp. 38–39). | recognition |
| [campaign#reputation-check-modifiers/2](/compendium/guide-campaign.html#reputation-check-modifiers) | GM decides recognition eligibility, observer modifier and circumstances (Core pp. 38–39). | recognition |
| [campaign#reputation-check-modifiers/3](/compendium/guide-campaign.html#reputation-check-modifiers) | GM decides recognition eligibility, observer modifier and circumstances (Core pp. 38–39). | recognition |
| [campaign#reputation-check-modifiers/4](/compendium/guide-campaign.html#reputation-check-modifiers) | GM decides recognition eligibility, observer modifier and circumstances (Core pp. 38–39). | recognition |
| [characters#age-physical-details-and-carrying-capacity/1](/compendium/guide-characters.html#age-physical-details-and-carrying-capacity) | Apply displayed Human adjustments manually. Check other species separately (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#age-physical-details-and-carrying-capacity/2](/compendium/guide-characters.html#age-physical-details-and-carrying-capacity) | Apply displayed Human adjustments manually. Check other species separately (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#age-physical-details-and-carrying-capacity/3](/compendium/guide-characters.html#age-physical-details-and-carrying-capacity) | Copy optional Human dimensions to Appearance. Keep species size and reach (Core p. 37). | human-build |
| [characters#age-physical-details-and-carrying-capacity/4](/compendium/guide-characters.html#age-physical-details-and-carrying-capacity) | Core p. 122 and FALLOUT-56. Compare actual weight with fractional thresholds including Small Frame. | 490a-H6 |
| [characters#age-physical-details-and-carrying-capacity/5](/compendium/guide-characters.html#age-physical-details-and-carrying-capacity) | Confirm carrier access and actual capacity. Transfer cargo using Carry status (Core p. 122). | carrier-load |
| [characters#age-physical-details-and-carrying-capacity/6](/compendium/guide-characters.html#age-physical-details-and-carrying-capacity) | Apply age adjustments separately once. Confirm carrying Strength and starting level (Core pp. 36, 122). | age-preview manual-aging |
| [characters#table-1-9-aging-effects/1](/compendium/guide-characters.html#table-1-9-aging-effects) | Preview cumulative Human adjustments only. Track manually (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#table-1-9-aging-effects/2](/compendium/guide-characters.html#table-1-9-aging-effects) | Preview cumulative Human adjustments only. Track manually (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#table-1-9-aging-effects/3](/compendium/guide-characters.html#table-1-9-aging-effects) | Preview cumulative Human adjustments only. Track manually (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#table-1-9-aging-effects/4](/compendium/guide-characters.html#table-1-9-aging-effects) | Preview cumulative Human adjustments only. Track manually (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#table-1-9-aging-effects/5](/compendium/guide-characters.html#table-1-9-aging-effects) | Preview cumulative Human adjustments only. Track manually (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#table-1-9-aging-effects/6](/compendium/guide-characters.html#table-1-9-aging-effects) | Preview cumulative Human adjustments only. Track manually (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#table-1-9-aging-effects/7](/compendium/guide-characters.html#table-1-9-aging-effects) | Preview cumulative Human adjustments only. Track manually (Core p. 36, FUTURE-88). | age-preview manual-aging |
| [characters#table-1-11-height-and-weight/1](/compendium/guide-characters.html#table-1-11-height-and-weight) | Calculate dimensions from the listed bases. Players may choose averages or record other plausible values (Core p. 37). | human-build |
| [characters#table-1-11-height-and-weight/2](/compendium/guide-characters.html#table-1-11-height-and-weight) | Calculate dimensions from the listed bases. Players may choose averages or record other plausible values (Core p. 37). | human-build |
| [characters#table-1-11-height-and-weight/3](/compendium/guide-characters.html#table-1-11-height-and-weight) | Calculate dimensions from the listed bases. Players may choose averages or record other plausible values (Core p. 37). | human-build |
| [characters#academic/2](/compendium/guide-characters.html#academic) | Core p. 33. Require age 23, three eligible skills, competence on overlaps and +3 Wealth. | academic |
| [characters#academic/3](/compendium/guide-characters.html#academic) | Core p. 33. Require age 23, three eligible skills, competence on overlaps and +3 Wealth. | academic |
| [characters#academic/4](/compendium/guide-characters.html#academic) | Core pp. 33–34 and CORE-64. Grant a named language capability per occupation choice. Only purchased ranks qualify for Linguist. Arcane lore remains reference only. | CORE-64 linguist-training |
| [characters#academic/5](/compendium/guide-characters.html#academic) | Core p. 33. Require age 23, three eligible skills, competence on overlaps and +3 Wealth. | academic |
| [classes#classes-talents-and-prestige-paths/1](/compendium/guide-classes.html#classes-talents-and-prestige-paths) | Check eligibility before applying new class benefits. Core pp. 40–42 and Fallout prestige classes. | class-eligibility class-review |
| [classes#action-points-by-class/1](/compendium/guide-classes.html#action-points-by-class) | Compare action point awards at total levels 3 and 4 across all selectable classes, including Swindler. Core pp. 20–35 and Future pp. 17–36. | class-awards |
| [classes#action-points-by-class/2](/compendium/guide-classes.html#action-points-by-class) | Compare action point awards at total levels 3 and 4 across all selectable classes, including Swindler. Core pp. 20–35 and Future pp. 17–36. | class-awards |
| [classes#action-points-by-class/3](/compendium/guide-classes.html#action-points-by-class) | Compare action point awards at total levels 3 and 4 across all selectable classes, including Swindler. Core pp. 20–35 and Future pp. 17–36. | class-awards |
| [classes#action-points-by-class/5](/compendium/guide-classes.html#action-points-by-class) | Compare action point awards at total levels 3 and 4 across all selectable classes, including Swindler. Core pp. 20–35 and Future pp. 17–36. | class-awards |
| [classes#prestige-classes/1](/compendium/guide-classes.html#prestige-classes) | Check eligibility before applying new class benefits. Core pp. 40–42 and Fallout prestige classes. | class-eligibility class-review |
| [classes#hunter-trap-lookup/1](/compendium/guide-classes.html#hunter-trap-lookup) | Fallout p. 41, FALLOUT-33. Skills tracks trap states and rolls damage per confirmed target. Confirm setup, triggers, targets and external checks at the table. | hunter-profiles hunter-tracking |
| [classes#hunter-trap-lookup/2](/compendium/guide-classes.html#hunter-trap-lookup) | Fallout p. 41, FALLOUT-33. Skills tracks trap states and rolls damage per confirmed target. Confirm setup, triggers, targets and external checks at the table. | hunter-profiles hunter-tracking |
| [classes#hunter-trap-lookup/3](/compendium/guide-classes.html#hunter-trap-lookup) | Fallout p. 41, FALLOUT-33. Skills tracks trap states and rolls damage per confirmed target. Confirm setup, triggers, targets and external checks at the table. | hunter-profiles hunter-tracking |
| [classes#hunter-trap-lookup/4](/compendium/guide-classes.html#hunter-trap-lookup) | Fallout p. 41, FALLOUT-33. Skills tracks trap states and rolls damage per confirmed target. Confirm setup, triggers, targets and external checks at the table. | hunter-profiles hunter-tracking |
| [classes#hunter-trap-lookup/5](/compendium/guide-classes.html#hunter-trap-lookup) | Fallout p. 41, FALLOUT-33. Skills tracks trap states and rolls damage per confirmed target. Confirm setup, triggers, targets and external checks at the table. | hunter-profiles hunter-tracking |
| [classes#hunter-trap-lookup/6](/compendium/guide-classes.html#hunter-trap-lookup) | Fallout p. 41, FALLOUT-33. Skills tracks trap states and rolls damage per confirmed target. Confirm setup, triggers, targets and external checks at the table. | hunter-profiles hunter-tracking hunter-group |
| [classes#hunter-trap-lookup/7](/compendium/guide-classes.html#hunter-trap-lookup) | Fallout p. 41, FALLOUT-33. Skills tracks trap states and rolls damage per confirmed target. Confirm setup, triggers, targets and external checks at the table. | hunter-profiles hunter-tracking hunter-group |
| [classes#ambassador-through-explorer/1](/compendium/guide-classes.html#ambassador-through-explorer) | Compare action point awards at total levels 3 and 4 across all selectable classes, including Swindler. Core pp. 20–35 and Future pp. 17–36. | class-awards |
| [classes#field-officer-through-xenophile/1](/compendium/guide-classes.html#field-officer-through-xenophile) | Compare action point awards at total levels 3 and 4 across all selectable classes, including Swindler. Core pp. 20–35 and Future pp. 17–36. | class-awards |
| [classes#table-1-16-the-tracer/12](/compendium/guide-classes.html#table-1-16-the-tracer) | Tracer 1 awards Urban Tracking. GM controls trail progress (Future pp. 16, 34). | urban-tracking |
| [classes#explorer-advanced-class/1](/compendium/guide-classes.html#explorer-advanced-class) | Past pp. 35–36. Check entry with and without Guide using Spot 4 and Survival 6. Skill selection is exercised at level 7. | explorer-entry explorer-mastery |
| [classes#explorer-advanced-class/2](/compendium/guide-classes.html#explorer-advanced-class) | Past pp. 35–36. Check entry with and without Guide using Spot 4 and Survival 6. Skill selection is exercised at level 7. | explorer-entry explorer-mastery |
| [classes#explorer-track/1](/compendium/guide-classes.html#explorer-track) | Past pp. 35–36. Award feats and record spoken and written language choices. | explorer-grants explorer-language |
| [classes#explorer-trailblazing/1](/compendium/guide-classes.html#explorer-trailblazing) | Past p. 35, PAST-01. Skills applies Survival to travel time. Confirm terrain, party and ordinary travel hours, then track elapsed time and supplies separately. | explorer-grants trailblazing |
| [classes#explorer-sweep/1](/compendium/guide-classes.html#explorer-sweep) | Past pp. 35–36, PAST-01. Activate the +4 circumstance Spot bonus at encounter start, granted at class level 1. | explorer-sweep explorer-language |
| [classes#explorer-endurance/1](/compendium/guide-classes.html#explorer-endurance) | Past pp. 35–36. Award feats and record spoken and written language choices. | explorer-grants explorer-endurance |
| [classes#explorer-bonus-language/1](/compendium/guide-classes.html#explorer-bonus-language) | Past pp. 35–36. Award feats and record spoken and written language choices. | explorer-grants explorer-language |
| [classes#explorer-bonus-feat/1](/compendium/guide-classes.html#explorer-bonus-feat) | Past pp. 35–36. Check both bonus levels and the Expedition Explorer feat list, including conventional Aircraft Operation. | explorer-entry |
| [classes#explorer-uncanny-dodge/1](/compendium/guide-classes.html#explorer-uncanny-dodge) | Past pp. 35–36. Grant or upgrade Uncanny Dodge without Evasion and test Defense when immobilized, surprised or flanked. | explorer-dodge |
| [classes#explorer-skill-mastery/1](/compendium/guide-classes.html#explorer-skill-mastery) | Past pp. 35–36. Check selection count, distinct class skills and taking 10 under stress after reload. | explorer-mastery explorer-stress |
| [classes#explorer-sidekick/1](/compendium/guide-classes.html#explorer-sidekick) | Past pp. 35–36, PAST-02. Grant Sidekick at ten. Check leader score, level cap and replacement timing. The GM runs the follower. | explorer-sidekick |
| [combat#attacks-defense-and-firing-modes/1](/compendium/guide-combat.html#attacks-defense-and-firing-modes) | Choose a target, distance and firing mode. Check range, tracked ammunition and suppression cost. Players confirm target outcomes. | fire-modes firearm-range |
| [combat#burst-fire-autofire-and-suppression/1](/compendium/guide-combat.html#burst-fire-autofire-and-suppression) | Spend loaded rounds once. Track unknown loads and confirm targets (CORE-65). | fire-modes pl7-firearms seeker-shot |
| [combat#burst-fire-autofire-and-suppression/2](/compendium/guide-combat.html#burst-fire-autofire-and-suppression) | Confirm firing mode, burst setting and affected targets. Resolve individual saves (Core pp. 80–82, 149–150). | fire-modes pl7-firearms |
| [combat#burst-fire-autofire-and-suppression/3](/compendium/guide-combat.html#burst-fire-autofire-and-suppression) | Confirm firing mode, burst setting and affected targets. Resolve individual saves (Core pp. 80–82, 149–150). | fire-modes pl7-firearms |
| [combat#burst-fire-autofire-and-suppression/4](/compendium/guide-combat.html#burst-fire-autofire-and-suppression) | Confirm distance, exemptions and target saves. OICW uses two rounds (Fallout pp. 46–47, FUTURE-35). | fire-modes future-suppression |
| [combat#burst-fire-autofire-and-suppression/5](/compendium/guide-combat.html#burst-fire-autofire-and-suppression) | Confirm distance, exemptions and target saves. OICW uses two rounds (Fallout pp. 46–47, FUTURE-35). | fire-modes future-suppression |
| [combat#burst-fire-autofire-and-suppression/6](/compendium/guide-combat.html#burst-fire-autofire-and-suppression) | Confirm distance, exemptions and target saves. OICW uses two rounds (Fallout pp. 46–47, FUTURE-35). | fire-modes future-suppression |
| [combat#burst-fire-autofire-and-suppression/7](/compendium/guide-combat.html#burst-fire-autofire-and-suppression) | Check magazine preparation, action costs and weapon exceptions manually (Core pp. 87, 96–98, 136). | pl7-firearms reload-disabled future-loads historical-reload |
| [combat#knockout-blow/1](/compendium/guide-combat.html#knockout-blow) | Core pp. 108, 142, 148, CORE-26. Combat checks size-adjusted Defense, conversion and automatic critical damage. Confirm eligibility, reach and action cost. Resolve provocation and the target’s save separately. | knockout-blow knockout-conversion |
| [combat#helping-allies-and-attacking-an-area/1](/compendium/guide-combat.html#helping-allies-and-attacking-an-area) | Core pp. 29, 149 and Future p. 14. Combat checks melee aid against Defense 10 and calculates the selected bonus. Confirm position and apply the benefit once against the named opponent on the ally’s next turn. | melee-aid aid-oath |
| [combat#helping-allies-and-attacking-an-area/2](/compendium/guide-combat.html#helping-allies-and-attacking-an-area) | Core p. 149 and CORE-65. Apply firing mode and ammunition rules to area attacks. Resolve individual saves and untracked loads at the table. | fire-modes |
| [combat#helping-allies-and-attacking-an-area/3](/compendium/guide-combat.html#helping-allies-and-attacking-an-area) | Core pp. 149–150. Combat checks range, rolls against Defense 10 beyond the first increment and locates the landing corner. Supply the printed increment and distance, spend stock once in Gear and resolve the burst and individual saves separately. | throw-range throw-action |
| [feats#feats-perks-and-traits/1](/compendium/guide-feats.html#feats-perks-and-traits) | Fallout pp. 15–16. Check two distinct eligible traits separately from feats. | trait-selections |
| [feats#armor-proficiency/1](/compendium/guide-feats.html#armor-proficiency) | Core pp. 80–81. Equip armor and apply its proficiency-dependent bonus and penalties. | armor-proficiency |
| [feats#armor-proficiency/2](/compendium/guide-feats.html#armor-proficiency) | Core pp. 80–81. Require earlier armor proficiencies. | armor-sequence |
| [feats#feats-from-action-boost-to-charismatic-plus/1](/compendium/guide-feats.html#feats-from-action-boost-to-charismatic-plus) | Future p. 12. Replace action dice with d8s independently of Daredevil. | action-boost |
| [feats#feats-from-action-boost-to-charismatic-plus/3](/compendium/guide-feats.html#feats-from-action-boost-to-charismatic-plus) | Future p. 12 and FUTURE-95. Soldier can select campaign powered proficiency with light and medium training. | FUTURE-95 powered-bonus |
| [feats#feats-from-craft-cybernetics-to-mastercrafter/1](/compendium/guide-feats.html#feats-from-craft-cybernetics-to-mastercrafter) | Future p. 13 and FUTURE-02. Check Craft and science ranks. Use the workshop for project time and costs with GM-supplied project details. | FUTURE-02 craft-cybernetics |
| [feats#feats-from-craft-cybernetics-to-mastercrafter/2](/compendium/guide-feats.html#feats-from-craft-cybernetics-to-mastercrafter) | Future p. 13. Check Technosavant eligibility and resolve surgery, injury and fatigue. Track the patient separately. | cyber-surgery cyber-eligibility |
| [feats#feats-from-craft-cybernetics-to-mastercrafter/3](/compendium/guide-feats.html#feats-from-craft-cybernetics-to-mastercrafter) | Future p. 13. Check repeat eligibility and safe capacity. Players supply the installed count. | cyber-surgery cyber-eligibility |
| [feats#feats-from-craft-cybernetics-to-mastercrafter/6](/compendium/guide-feats.html#feats-from-craft-cybernetics-to-mastercrafter) | Future p. 13. Permit untrained checks without granting ranks or bypassing origin restrictions. | jack |
| [feats#feats-from-craft-cybernetics-to-mastercrafter/7](/compendium/guide-feats.html#feats-from-craft-cybernetics-to-mastercrafter) | Future p. 13 and FUTURE-02. Check Craft and science ranks. Use the workshop for project time and costs with GM-supplied project details. | FUTURE-02 mastercrafter |
| [feats#feats-from-craft-cybernetics-to-mastercrafter/8](/compendium/guide-feats.html#feats-from-craft-cybernetics-to-mastercrafter) | Future p. 13, FUTURE-97. Workshop applies grade to Craft DC, purchase DC and XP. Confirm the item and base costs and apply the completed improvement manually. | mastercraft-grades mastercrafter |
| [feats#feats-from-craft-cybernetics-to-mastercrafter/9](/compendium/guide-feats.html#feats-from-craft-cybernetics-to-mastercrafter) | Future p. 13, FUTURE-97. Workshop applies grade to Craft DC, purchase DC and XP. Confirm the item and base costs and apply the completed improvement manually. | mastercraft-grades mastercrafter |
| [feats#feats-from-craft-cybernetics-to-mastercrafter/10](/compendium/guide-feats.html#feats-from-craft-cybernetics-to-mastercrafter) | Future p. 13, FUTURE-97. Workshop applies grade to Craft DC, purchase DC and XP. Confirm the item and base costs and apply the completed improvement manually. | mastercraft-grades mastercrafter |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/1](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future p. 14. Check Tracer eligibility and replace damage with paralysis. Confirm anatomy, interruption and target save at the table. | pinch feat-minima imported-gates |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/2](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future p. 14. Track primary and broken oaths, aid for eligible allies and attacks. Players confirm enemy allegiance. | oath |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/4](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/5](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/6](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/7](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/14](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/15](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/16](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/17](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#feats-from-nerve-pinch-to-starship-battle-run/18](/compendium/guide-feats.html#feats-from-nerve-pinch-to-starship-battle-run) | Future pp. 14, 33. Skills checks Search, records destroyed targets and awards Wealth once. Confirm time, identity and previous salvage outside this roster. | salvage-table salvage-tech salvage-wealth salvage-roll |
| [feats#ultra-immune-system/1](/compendium/guide-feats.html#ultra-immune-system) | Future p. 16. Check Constitution 13, apply the hazard bonus and record drain as temporary damage. Players adjust recovery over time. | feat-minima |
| [feats#ultra-immune-system/2](/compendium/guide-feats.html#ultra-immune-system) | Future p. 16. Check Constitution 13, apply the hazard bonus and record drain as temporary damage. Players adjust recovery over time. | ultra-save ultra-drain |
| [feats#urban-tracking/1](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/2](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/3](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/4](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/5](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/6](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/7](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/8](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/9](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/10](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/11](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#urban-tracking/12](/compendium/guide-feats.html#urban-tracking) | Tracer 1 grants Urban Tracking. Confirm circumstances, retries and GM-secret check count (Future pp. 16, 34). | urban-tracking |
| [feats#adjudication-notes/1](/compendium/guide-feats.html#adjudication-notes) | Future p. 13 and FUTURE-02. Check Craft and science ranks. Use the workshop for project time and costs with GM-supplied project details. | FUTURE-02 |
| [feats#expert-scrounger/1](/compendium/guide-feats.html#expert-scrounger) | Apocalypse p. 59. Activate Expert Scrounger for a Search check when scavenging. | salvage |
| [feats#fight-with-anything/1](/compendium/guide-feats.html#fight-with-anything) | Apocalypse p. 59. Remove the improvised attack penalty with Fight with Anything. | improvised feat-minima |
| [feats#mounted-combat/1](/compendium/guide-feats.html#mounted-combat) | Apocalypse p. 59. Check Ride for Lawbringer selection. Enter the attack total and resolve the once-per-round reaction. | mounted skill-gates |
| [feats#mutation-damage-boost/1](/compendium/guide-feats.html#mutation-damage-boost) | Apocalypse p. 59. Spend before attacking, including misses. Track each mutation independently. Resolve unlisted attacks at the table. | APOCALYPSE-13 |
| [feats#mutation-immunity/1](/compendium/guide-feats.html#mutation-immunity) | Apocalypse p. 59. Block later purchases and Re-Evolution replacements with Mutation Immunity. | immunity mutation-gates |
| [feats#rad-soaker/1](/compendium/guide-feats.html#rad-soaker) | Apocalypse p. 59. Check Great Fortitude and show the exposure reduction by the radiation save. Determine intensity at the table. | exposure soaker imported-gates |
| [feats#sense-mutation/1](/compendium/guide-feats.html#sense-mutation) | Apocalypse pp. 59–60, Core p. 74. Skills checks range, opposed Spot margins and retry timing. Confirm the action, subject, GM opposition and elapsed days. GM controls disclosure. | sense-mutation |
| [feats#shrewd-bargainer/1](/compendium/guide-feats.html#shrewd-bargainer) | Apocalypse p. 60. Apply Shrewd Bargainer to a chosen Diplomacy check when bartering. | salvage skill-gates |
| [feats#thrifty-mechanic/1](/compendium/guide-feats.html#thrifty-mechanic) | Apocalypse p. 60. Check Repair ranks and calculate reduced parts costs from the supplied project requirement. | thrifty-mechanic skill-gates |
| [feats#historical-feat-availability-and-surgery/1](/compendium/guide-feats.html#historical-feat-availability-and-surgery) | Past pp. 17–20 and CORE-62. Apply both missing Surgery penalties. Historical technology restrictions depend on the selected era. | surgery |
| [feats#sidekick/1](/compendium/guide-feats.html#sidekick) | Past pp. 20, 36. Check the leader score, follower level cap and replacement timing. The GM runs the follower. | explorer-sidekick |
| [feats#quick-reload-with-historical-weapons/1](/compendium/guide-feats.html#quick-reload-with-historical-weapons) | Past p. 19. Gear and Combat show reload timing for recognized historical weapons. Spend actions and update ammunition manually. | historical-reload |
| [health#field-treatment-and-healing/1](/compendium/guide-health.html#field-treatment-and-healing) | Confirm kit, checks, elapsed time and patient limits. Apply the preview once (Core pp. 75–76, 143). | field-treatment CORE-60 CORE-63 |
| [health#field-treatment-and-healing/2](/compendium/guide-health.html#field-treatment-and-healing) | Confirm kit, checks, elapsed time and patient limits. Apply the preview once (Core pp. 75–76, 143). | field-treatment CORE-60 CORE-63 |
| [health#field-treatment-and-healing/3](/compendium/guide-health.html#field-treatment-and-healing) | Preview capped ordinary healing. Handle special bonuses, temporary ability damage and recording separately (Core p. 143). | rest-preview field-treatment |
| [health#field-treatment-and-healing/4](/compendium/guide-health.html#field-treatment-and-healing) | Preview capped ordinary healing. Handle special bonuses, temporary ability damage and recording separately (Core p. 143). | rest-preview field-treatment |
| [health#field-treatment-and-healing/5](/compendium/guide-health.html#field-treatment-and-healing) | Confirm kit, checks, elapsed time and patient limits. Apply the preview once (Core pp. 75–76, 143). | field-treatment CORE-60 CORE-63 |
| [health#field-treatment-and-healing/6](/compendium/guide-health.html#field-treatment-and-healing) | Preview capped ordinary healing. Handle special bonuses, temporary ability damage and recording separately (Core p. 143). | rest-preview field-treatment |
| [health#disabled-at-0-hit-points/1](/compendium/guide-health.html#disabled-at-0-hit-points) | Identify strenuous actions and finish a pending attack once (Core pp. 142–143). | 490a-H5 reload-disabled CORE-63 |
| [health#dying-and-dead/1](/compendium/guide-health.html#dying-and-dead) | Advance checks manually. Remain Conscious does not waive stabilization (Core pp. 26, 142–143). | CORE-60 CORE-63 unable-to-act fatal-stabilization death |
| [health#injury-recovery-and-persistent-character-effects/1](/compendium/guide-health.html#injury-recovery-and-persistent-character-effects) | Check damage, HP pools and recovery separately. Confirm in-game timing (Core pp. 142–143). | 490a-H5 CORE-60 CORE-63 damage-pools healing |
| [health#injury-recovery-and-persistent-character-effects/2](/compendium/guide-health.html#injury-recovery-and-persistent-character-effects) | Check natural healing eligibility and capped doses. Preview ordinary rest and track care limits separately (CORE-22). | CORE-60 healing rest-preview field-treatment |
| [health#injury-recovery-and-persistent-character-effects/3](/compendium/guide-health.html#injury-recovery-and-persistent-character-effects) | Exposure examples and damage tracking only. Confirm overlaps, incubation and progression separately (Future pp. 81–82). | debris-exposure exposure soaker FALLOUT-46 damage-pools |
| [health#injury-recovery-and-persistent-character-effects/4](/compendium/guide-health.html#injury-recovery-and-persistent-character-effects) | Track individual doses, withdrawal and recovery. Confirm elapsed days and treatment (DRUGS-02). | daily-recovery withdrawal-relief FALLOUT-45 psycho |
| [health#injury-recovery-and-persistent-character-effects/5](/compendium/guide-health.html#injury-recovery-and-persistent-character-effects) | Specific drain conversion and dose effects only. Track disease, poison and save schedules separately. | ultra-drain psycho |
| [health#injury-recovery-and-persistent-character-effects/6](/compendium/guide-health.html#injury-recovery-and-persistent-character-effects) | Rad-X stacking and withdrawal suppression are tested examples. Confirm elapsed time and other overlaps separately. | rad-x-doses withdrawal-relief FALLOUT-45 |
| [weapons#brain-buster/1](/compendium/guide-weapons.html#brain-buster) | Choose the primary end and select the same weapon twice in Full attack (Apocalypse p. 25) | brain-buster |
| [weapons#dirty-gun/1](/compendium/guide-weapons.html#dirty-gun) | Load ordinary or irradiated debris and replace CO₂ every two shots. Confirm actions and hit exposure (Apocalypse p. 25) | apocalypse-fire cartridge-costs apocalypse-table |
| [weapons#disc-shooter/1](/compendium/guide-weapons.html#disc-shooter) | Load one disk or shuriken without a cartridge. Confirm acquisition (Apocalypse p. 25) | apocalypse-fire cartridge-costs apocalypse-table reload-disabled |
| [weapons#rock-launcher/1](/compendium/guide-weapons.html#rock-launcher) | Track five shots or two for the heavy launcher. Confirm rocks and provoking actions (Apocalypse pp. 25–26) | apocalypse-fire cartridge-costs |
| [weapons#heavy-rock-launcher/1](/compendium/guide-weapons.html#heavy-rock-launcher) | Track five shots or two for the heavy launcher. Confirm rocks and provoking actions (Apocalypse pp. 25–26) | apocalypse-fire cartridge-costs |
| [weapons#tire-shredder/1](/compendium/guide-weapons.html#tire-shredder) | Add +2 and load four bolts and a cartridge together. Confirm a provoking full round (Apocalypse p. 26) | apocalypse-fire cartridge-costs |
| [weapons#irradiated-debris/1](/compendium/guide-weapons.html#irradiated-debris) | Preview proximity exposure and flag low exposure on hits. Track time and resolve saves separately (Apocalypse pp. 25–26) | apocalypse-fire debris-exposure |
| [weapons#table-2-12--ammunition/1](/compendium/guide-weapons.html#table-2-12--ammunition) | Record loose ammunition from TU lots. Confirm local trade and individual weights (Apocalypse p. 26) | apocalypse-table cartridge-costs apocalypse-fire |
| [weapons#table-2-12--ammunition/2](/compendium/guide-weapons.html#table-2-12--ammunition) | Record loose ammunition from TU lots. Confirm local trade and individual weights (Apocalypse p. 26) | apocalypse-table apocalypse-fire |
| [weapons#table-2-12--ammunition/3](/compendium/guide-weapons.html#table-2-12--ammunition) | Record loose ammunition from TU lots. Confirm local trade and individual weights (Apocalypse p. 26) | apocalypse-table apocalypse-fire |
| [weapons#table-3-7--progress-level-6-ammunition-types/2](/compendium/guide-weapons.html#table-3-7--progress-level-6-ammunition-types) | Confirm source and track the weight of standard packs and shards separately (Future pp. 69, 73) | pl7-firearms |
| [weapons#table-3-7--progress-level-6-ammunition-types/3](/compendium/guide-weapons.html#table-3-7--progress-level-6-ammunition-types) | Confirm source and track the weight of standard packs and shards separately (Future pp. 69, 73) | pl7-firearms |
| [weapons#table-3-11-progress-level-7-ranged-weapons/1](/compendium/guide-weapons.html#table-3-11-progress-level-7-ranged-weapons) | Record named prototypes. Standard attacks only (Future pp. 73–74, FUTURE-102). | gravity-prototypes |
| [weapons#table-3-11-progress-level-7-ranged-weapons/2](/compendium/guide-weapons.html#table-3-11-progress-level-7-ranged-weapons) | Record named prototypes. Standard attacks only (Future pp. 73–74, FUTURE-102). | gravity-prototypes |
| [weapons#table-3-11-progress-level-7-ranged-weapons/3](/compendium/guide-weapons.html#table-3-11-progress-level-7-ranged-weapons) | Record the approved issue, reserve and transfers separately. Correct the pistol license under FUTURE-37. | pl7-firearms |
| [weapons#table-3-11-progress-level-7-ranged-weapons/4](/compendium/guide-weapons.html#table-3-11-progress-level-7-ranged-weapons) | Record the approved issue, reserve and transfers separately. Correct the pistol license under FUTURE-37. | pl7-firearms |
| [weapons#table-3-11-progress-level-7-ranged-weapons/5](/compendium/guide-weapons.html#table-3-11-progress-level-7-ranged-weapons) | Record the approved issue, reserve and transfers separately. Correct the pistol license under FUTURE-37. | pl7-firearms |
| [weapons#table-3-11-progress-level-7-ranged-weapons/6](/compendium/guide-weapons.html#table-3-11-progress-level-7-ranged-weapons) | Check Personal Firearms Proficiency independently of access (Future p. 73). | gravity-prototypes pl7-firearms |
| [weapons#table-3-11-progress-level-7-ranged-weapons/7](/compendium/guide-weapons.html#table-3-11-progress-level-7-ranged-weapons) | Record the approved issue, reserve and transfers separately. Correct the pistol license under FUTURE-37. | pl7-firearms |
| [weapons#table-3-13-progress-level-7-ammunition-types/1](/compendium/guide-weapons.html#table-3-13-progress-level-7-ammunition-types) | Record named 20-round lots after GM approval. Confirm access, caliber, trade and action timing (Future p. 73) | future-lots future-loads |
| [weapons#table-3-13-progress-level-7-ammunition-types/2](/compendium/guide-weapons.html#table-3-13-progress-level-7-ammunition-types) | Record named 20-round lots after GM approval. Confirm access, caliber, trade and action timing (Future p. 73) | future-lots future-loads |
| [weapons#table-3-13-progress-level-7-ammunition-types/3](/compendium/guide-weapons.html#table-3-13-progress-level-7-ammunition-types) | Confirm source and track the weight of standard packs and shards separately (Future pp. 69, 73) | pl7-firearms |
| [weapons#table-3-13-progress-level-7-ammunition-types/4](/compendium/guide-weapons.html#table-3-13-progress-level-7-ammunition-types) | Record named 20-round lots after GM approval. Confirm access, caliber, trade and action timing (Future p. 73) | future-lots future-loads |
| [weapons#table-3-14-progress-level-7-explosives-and-splash-weapons/1](/compendium/guide-weapons.html#table-3-14-progress-level-7-explosives-and-splash-weapons) | Issue a named prototype after GM approval. Confirm landing, targets and saves (Future pp. 73–74). | cloud-rounds throw-range throw-action |
| [weapons#table-3-14-progress-level-7-explosives-and-splash-weapons/2](/compendium/guide-weapons.html#table-3-14-progress-level-7-explosives-and-splash-weapons) | Issue a named prototype after GM approval. Confirm landing, targets and saves (Future pp. 73–74). | gravitic-burst throw-range throw-action |
| [weapons#table-3-14-progress-level-7-explosives-and-splash-weapons/3](/compendium/guide-weapons.html#table-3-14-progress-level-7-explosives-and-splash-weapons) | Issue a named prototype after GM approval. Confirm landing, targets and saves (Future pp. 73–74). | stun-targets throw-range throw-action |
| [weapons#deflecting/1](/compendium/guide-weapons.html#deflecting) | Offer Skip Shot on eligible shots. Confirm the surface and remove eligible cover from target Defense (Core pp. 87–88, Future pp. 73–74) | future-loads deflecting-shot skip-minimum |
| [weapons#plasma-coated/1](/compendium/guide-weapons.html#plasma-coated) | Enter the armor included in Defense. Split the rolled total before resolving resistances separately (Future pp. 73–74) | future-loads plasma-shot |
| [weapons#seeker/1](/compendium/guide-weapons.html#seeker) | Add +1 only to ranged attacks with loaded seeker rounds. Confirm prototype supply (Future pp. 73–74) | future-loads seeker-shot future-suppression |
| [weapons#concussion-rifle/1](/compendium/guide-weapons.html#concussion-rifle) | Enter damage dealt and actual distance to the surface. GM resolves saves and movement (Future pp. 73–74, Core p. 215) | gravity-prototypes concussion-impact |
| [weapons#concussion-rod/1](/compendium/guide-weapons.html#concussion-rod) | Split rolled damage with the extra point to bludgeoning. Resolve resistance separately (Future pp. 73–74) | gravity-prototypes rod-split |
| [weapons#gravity-snare/1](/compendium/guide-weapons.html#gravity-snare) | Confirm hit and target save to roll duration. Resolve escape and track the target separately (Future pp. 73–74) | gravity-prototypes snare-save |
| [weapons#dissolver-grenade/1](/compendium/guide-weapons.html#dissolver-grenade) | Advance once per round. Confirm exposure, organic material and saves at each turn start (Future pp. 73–74, FUTURE-38) | cloud-rounds throw-range throw-action |
| [weapons#dissolver-grenade/2](/compendium/guide-weapons.html#dissolver-grenade) | Advance once per round. Confirm exposure, organic material and saves at each turn start (Future pp. 73–74, FUTURE-38) | cloud-rounds throw-range throw-action |
| [weapons#gravitic-grenade/1](/compendium/guide-weapons.html#gravitic-grenade) | Confirm landing, affected creatures and saves for shared burst damage (Future pp. 73–74) | gravitic-burst throw-range throw-action |
| [weapons#stun-grenade/1](/compendium/guide-weapons.html#stun-grenade) | Confirm immunity and sequential saves per target. Track stun separately (Future pp. 73–74, FUTURE-36) | stun-targets throw-range throw-action |
| [weapons#stun-grenade/2](/compendium/guide-weapons.html#stun-grenade) | Confirm immunity and sequential saves per target. Track stun separately (Future pp. 73–74, FUTURE-36) | stun-targets throw-range throw-action |
| [weapons#plasma-pistol/1](/compendium/guide-weapons.html#plasma-pistol) | Named PL 7 issue only. Use standard packs and Licensed (+1) at DC 17 (Future pp. 73–74, FUTURE-37) | pl7-firearms |
| [weapons#plasma-pistol/2](/compendium/guide-weapons.html#plasma-pistol) | Named PL 7 issue only. Use standard packs and Licensed (+1) at DC 17 (Future pp. 73–74, FUTURE-37) | pl7-firearms |
| [weapons#plasma-rifle/1](/compendium/guide-weapons.html#plasma-rifle) | Use standard packs. Confirm automatic fire targets at the table (Future pp. 73–74) | pl7-firearms |
| [weapons#rail-gun/1](/compendium/guide-weapons.html#rail-gun) | Issue separate 20-shard lots. Confirm magazine preparation (Future pp. 73–74) | pl7-firearms |
| [weapons#rail-gun-shards/1](/compendium/guide-weapons.html#rail-gun-shards) | Issue separate 20-shard lots. Confirm magazine preparation (Future pp. 73–74) | pl7-firearms |
| [weapons#sound-suppressor-weapon/1](/compendium/guide-weapons.html#sound-suppressor-weapon) | Confirm PL 7 ranged eligibility, settle trade and apply firing Listen DC only (Future p. 74, FUTURE-40) | weapon-suppressor |
| [weapons#sound-suppressor-weapon/2](/compendium/guide-weapons.html#sound-suppressor-weapon) | Confirm PL 7 ranged eligibility, settle trade and apply firing Listen DC only (Future p. 74, FUTURE-40) | weapon-suppressor |
| [weapons#gauss-rifle/1](/compendium/guide-weapons.html#gauss-rifle) | Confirm a hit and enter the target save. Apply double robot damage independently of shutdown (Future Tech pp. 19–20, FUTURE-28). | prototype-resolution prototype-weapons |
| [weapons#grav-glob-gun/1](/compendium/guide-weapons.html#grav-glob-gun) | Enter elapsed rounds and critical save. Track encumbrance and removal separately (Future Tech pp. 19–20) | grav-glob |
| [weapons#plasma-grenade/1](/compendium/guide-weapons.html#plasma-grenade) | Confirm the landing and target saves. Use a shared five-foot burst roll and spend the grenade (Future Tech pp. 20–21, FUTURE-27). | prototype-resolution prototype-spend prototype-weapons |
| [weapons#light-antitank-pistol/1](/compendium/guide-weapons.html#light-antitank-pistol) | Confirm extension and hit. Apply burst and discard separately (Future Tech p. 20) | antitank |
| [weapons#table-1-7--progress-level-7-ranged-weapons/3](/compendium/guide-weapons.html#table-1-7--progress-level-7-ranged-weapons) | Check launcher proficiency, extension, hit and damage. Discard manually (Future Tech p. 20). | antitank |
| [weapons#table-1-7--progress-level-7-ranged-weapons/4](/compendium/guide-weapons.html#table-1-7--progress-level-7-ranged-weapons) | Check magazine and attack estimates. Track actual attacks and expenditure separately (Future Tech pp. 20–21). | needle-fire |
| [weapons#table-1-7--progress-level-7-ranged-weapons/5](/compendium/guide-weapons.html#table-1-7--progress-level-7-ranged-weapons) | Check magazine and attack estimates. Track actual attacks and expenditure separately (Future Tech pp. 20–21). | needle-fire |
| [weapons#table-1-7--progress-level-7-ranged-weapons/8](/compendium/guide-weapons.html#table-1-7--progress-level-7-ranged-weapons) | Check launcher proficiency, extension, hit and damage. Discard manually (Future Tech p. 20). | antitank |
| [weapons#table-1-8--progress-level-7-melee-weapons/1](/compendium/guide-weapons.html#table-1-8--progress-level-7-melee-weapons) | One gauntlet at a time. Apply bonus only to a qualifying unarmed hit (Future Tech pp. 21–22). | power-cestus |
| [weapons#table-1-9--progress-level-7-ammunition-types/1](/compendium/guide-weapons.html#table-1-9--progress-level-7-ammunition-types) | Confirm material and hit. Track expenditure and apply delayed rolls separately (Future Tech pp. 20–21) | nano-delay |
| [weapons#table-1-9--progress-level-7-ammunition-types/2](/compendium/guide-weapons.html#table-1-9--progress-level-7-ammunition-types) | Confirm material and hit. Track expenditure and apply delayed rolls separately (Future Tech pp. 20–21) | nano-delay |
| [weapons#nanoround/1](/compendium/guide-weapons.html#nanoround) | Confirm material and hit. Track expenditure and apply delayed rolls separately (Future Tech pp. 20–21) | nano-delay |
| [weapons#nanoround-programming-settings/1](/compendium/guide-weapons.html#nanoround-programming-settings) | Display the programmed damage and roll duration. GM resolves paired values and targets (Future Tech p. 21). | nano-delay |
| [weapons#nanoround-programming-settings/2](/compendium/guide-weapons.html#nanoround-programming-settings) | Display the programmed damage and roll duration. GM resolves paired values and targets (Future Tech p. 21). | nano-delay |
| [weapons#nanoround-programming-settings/3](/compendium/guide-weapons.html#nanoround-programming-settings) | Display the programmed damage and roll duration. GM resolves paired values and targets (Future Tech p. 21). | nano-delay |
| [weapons#nanoround-programming-settings/4](/compendium/guide-weapons.html#nanoround-programming-settings) | Display the programmed damage and roll duration. GM resolves paired values and targets (Future Tech p. 21). | nano-delay |
| [weapons#nanoround-programming-settings/5](/compendium/guide-weapons.html#nanoround-programming-settings) | Display the programmed damage and roll duration. GM resolves paired values and targets (Future Tech p. 21). | nano-delay |
| [weapons#needle-pistol/1](/compendium/guide-weapons.html#needle-pistol) | Estimate a burst or area attack. GM confirms rifle area. Record expenditure separately (Future Tech p. 21) | needle-fire |
| [weapons#needle-rifle/1](/compendium/guide-weapons.html#needle-rifle) | Estimate a burst or area attack. GM confirms rifle area. Record expenditure separately (Future Tech p. 21) | needle-fire |
| [weapons#power-cestus/1](/compendium/guide-weapons.html#power-cestus) | Confirm a qualifying hit and record each gauntlet separately (Future Tech p. 22) | power-cestus |
| [weapons#render-rifle/1](/compendium/guide-weapons.html#render-rifle) | Enter target save. Resolve slashing damage and apply ability damage separately (Future Tech p. 22) | render-hit |
| [weapons#zero-point-energy-battery--weapon-gadget/1](/compendium/guide-weapons.html#zero-point-energy-battery--weapon-gadget) | Check pack compatibility and record calculated changes manually (Future Tech p. 22) | zero-point |

## Named regression scenarios

The 490a cases address the audit of commit `490a0a5`. Each row identifies the path exercised and its source. The [scenario definitions](../scripts/rules-scenarios.js) specify which test titles must pass. The [test inventory](regression-cases.json) also protects each individual test and parameter case across the suite.

| Case | Subject and path | Source | Implementation | Regression |
|---|---|---|---|---|
| xp-cap | XP award limit · Cap 5,000 plus 6,000 XP to 9,999 | Core 40 | [advancement.js](../packages/rules/advancement.js) | [advancement.test.js](../apps/web/src/advancement.test.js) |
| xp-benefits | Level benefits · Check all 20 rows, Super Mutant and Deathclaw adjustments | Core 19, 40–42, Fallout 6, 9 | [advancement.js](../packages/rules/advancement.js) | [advancement.test.js](../apps/web/src/advancement.test.js) |
| xp-apply | Level application · Stage and apply one capped level and reload | Core 19, 40–42 | [level-up.js](../packages/rules/level-up.js) | [progression.test.jsx](../apps/web/src/views/progression.test.jsx) |
| pl7-firearms | Plasma and rail weapons · Issue, load, attack, restore and return partial reserves | Future 69, 73–74 · FUTURE-37 | [pl7-firearms.js](../packages/rules/pl7-firearms.js) | [pl7-firearms.test.jsx](../apps/web/src/pl7-firearms.test.jsx) |
| grav-glob | Grav-glob gun · Check weight, critical attachment and removal | Future Tech 19–20 | [tech-weapons.js](../packages/rules/tech-weapons.js) | [tech-weapons.test.jsx](../apps/web/src/tech-weapons.test.jsx) |
| antitank | Light antitank pistol · Check extension, proficiency, range, hardness and burst | Future Tech 20, Core 83 | [tech-weapons.js](../packages/rules/tech-weapons.js) | [tech-weapons.test.jsx](../apps/web/src/tech-weapons.test.jsx) |
| power-cestus | Power cestus · Gate lethal bonus damage on feat and hit | Future Tech 22 | [tech-weapons.js](../packages/rules/tech-weapons.js) | [tech-weapons.test.jsx](../apps/web/src/tech-weapons.test.jsx) |
| render-hit | Render rifle · Separate Reflex and Constitution damage | Future Tech 22 | [tech-weapons.js](../packages/rules/tech-weapons.js) | [tech-weapons.test.jsx](../apps/web/src/tech-weapons.test.jsx) |
| zero-point | Zero-point battery · Check power pack eligibility, clip and price | Future Tech 22 | [tech-weapons.js](../packages/rules/tech-weapons.js) | [tech-weapons.test.jsx](../apps/web/src/tech-weapons.test.jsx) |
| nano-delay | Nanorounds · Calculate purchase DC and delayed duration for one material | Future Tech 20–21 · FUTURE-23 | [special-ammunition.js](../packages/rules/special-ammunition.js) | [special-ammunition.test.jsx](../apps/web/src/special-ammunition.test.jsx) |
| needle-fire | Needle weapons · Check autofire area, jam, Burst Fire and remaining magazine | Future Tech 20–21, Core 80–82, 149–150 | [special-ammunition.js](../packages/rules/special-ammunition.js) | [special-ammunition.test.jsx](../apps/web/src/special-ammunition.test.jsx) |
| rest-preview | Ordinary rest · Preview capped healing using actual level after eligibility checks | Core 142–143 · CORE-22 CORE-60 CORE-63 | [rest-preview.js](../packages/rules/rest-preview.js) | [rest-preview.test.jsx](../apps/web/src/rest-preview.test.jsx) |
| field-treatment | Field treatment · Preview medical care after table confirmation | Core 75–76, 142–143 | [field-treatment.js](../packages/rules/field-treatment.js) | [field-treatment.test.jsx](../apps/web/src/field-treatment.test.jsx) |
| unable-to-act | Incapacitation · Block actions while dead or unconscious | Core 132,142–143 | [injury-recovery.js](../packages/rules/injury-recovery.js) | [total-defense.test.jsx](../apps/web/src/total-defense.test.jsx) |
| fatal-stabilization | Dying · A failed save at −9 HP ends recovery | Core 142–143 | [injury-recovery.js](../packages/rules/injury-recovery.js) | [injury-recovery.test.jsx](../apps/web/src/injury-recovery.test.jsx) |
| damage-pools | Damage application · Mitigation, temporary HP and separate radiation damage | Core 142–143, Future 81–82 | [damage.js](../packages/rules/damage.js) | [damage.test.jsx](../apps/web/src/views/damage.test.jsx) |
| daily-recovery | Addiction · Apply treatment, retain progress on failure and reset on reuse | Drugs 1 · DRUGS-02 | [chem-effects.js](../packages/rules/chem-effects.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| withdrawal-relief | Withdrawal · Distinguish suppression and targeted removal | Drugs 1 · DRUGS-02 | [chem-effects.js](../packages/rules/chem-effects.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| rad-x-doses | Rad-X · Cap radiation bonus and expire doses independently | Fallout 52–53, Drugs 1–2 · FALLOUT-23 DRUGS-04 | [chem-effects.js](../packages/rules/chem-effects.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| urban-tracking | Urban Tracking · Check the Tracer grant, population DC, fast search and ordinary inquiries | Future 16, 34 | [urban-tracking.js](../packages/rules/urban-tracking.js) | [urban-tracking.test.jsx](../apps/web/src/urban-tracking.test.jsx) |
| recognition | Reputation · Resolve observer recognition and temporary social modifiers | Core 38–39 | [reputation.js](../packages/rules/reputation.js) | [reputation.test.jsx](../apps/web/src/reputation.test.jsx) |
| carrier-load | Animal or vehicle cargo · Check selected stored items against supplied capacity | Core 122 | [carrier-load.js](../packages/rules/carrier-load.js) | [carrier-load.test.jsx](../apps/web/src/carrier-load.test.jsx) |
| human-build | Height and weight · Calculate optional Human dimensions from two rolls | Core 37 | [physical-details.js](../packages/rules/physical-details.js) | [review-core.test.jsx](../apps/web/src/review-core.test.jsx) |
| age-preview | Aging · Show cumulative Human adjustments without changing base scores | Core 36 · FUTURE-88 | [physical-details.js](../packages/rules/physical-details.js) | [review-core.test.jsx](../apps/web/src/review-core.test.jsx) |
| weapon-suppressor | sound suppressor weapon · Confirm PL 7 ranged eligibility, settle trade and apply firing Listen DC only (Future p. 74, FUTURE-40) | Future 73–74 · FUTURE-40 | [sound-suppressor.js](../packages/rules/sound-suppressor.js) | [sound-suppressor.test.jsx](../apps/web/src/sound-suppressor.test.jsx) |
| stun-targets | stun grenade · Confirm immunity and sequential saves per target. Track stun separately (Future pp. 73–74, FUTURE-36) | Future 73–74 · FUTURE-36 | [future-grenades.js](../packages/rules/future-grenades.js) | [future-grenades.test.jsx](../apps/web/src/future-grenades.test.jsx) |
| gravitic-burst | gravitic grenade · Confirm landing, affected creatures and saves for shared burst damage (Future pp. 73–74) | Future 73–74 | [future-grenades.js](../packages/rules/future-grenades.js) | [future-grenades.test.jsx](../apps/web/src/future-grenades.test.jsx) |
| cloud-rounds | dissolver grenade · Advance once per round. Confirm exposure, organic material and saves at each turn start (Future pp. 73–74, FUTURE-38) | Future 73–74 · FUTURE-38 | [future-grenades.js](../packages/rules/future-grenades.js) | [future-grenades.test.jsx](../apps/web/src/future-grenades.test.jsx) |
| gravity-prototypes | PL 7 prototypes · Confirm approval, equip, reload and restrict ranged devices to standard attacks | Future 73–74 · FUTURE-102 | [gravity-weapons.js](../packages/compendium/gravity-weapons.js) | [gravity-weapons.test.jsx](../apps/web/src/gravity-weapons.test.jsx) |
| rod-split | Concussion rod · Split critical damage including Knockout Blow and give odd points to bludgeoning | Future 73–74 · FUTURE-100 | [concussion.js](../packages/rules/concussion.js) | [gravity-weapons.test.jsx](../apps/web/src/gravity-weapons.test.jsx) |
| concussion-impact | Concussion rifle · Calculate push, prone save and falling damage using actual distance, gravity and Tumble | Future 73–74, 82–83, Core 215 · FUTURE-101 | [concussion.js](../packages/rules/concussion.js) | [concussion.test.jsx](../apps/web/src/concussion.test.jsx) |
| snare-save | Gravity snare · Resolve hit and target save, retain duration through corrections and show escape checks | Future 73–74 · FUTURE-102 | [gravity-snare.jsx](../apps/web/src/views/gravity-snare.jsx) | [gravity-snare.test.jsx](../apps/web/src/gravity-snare.test.jsx) |
| future-lots | PL 7 ammunition · Confirm named acquisition, DCs, restrictions, caliber and persistence for three 20-round lots | Future 73 | [future-gear.jsx](../apps/web/src/views/future-gear.jsx) | [future-gear.test.jsx](../apps/web/src/future-gear.test.jsx) |
| future-loads | Special loads · Track supply, weight, action limits, original reserves and catalog changes | Core 87,96–98,122,136, Future 73–74 · FALLOUT-56 | [future-ammo.js](../packages/rules/future-ammo.js) | [future-ammo.test.js](../apps/web/src/future-ammo.test.js) |
| deflecting-shot | Deflecting · Keep Skip Shot damage for the last round without permanently granting the feat | Future 73, Core 87–88 · FUTURE-99 | [attack-options.js](../packages/rules/attack-options.js) | [future-shot.test.jsx](../apps/web/src/future-shot.test.jsx) |
| skip-minimum | Skip Shot · Require at least two dice and apply the benefit only once | Core 87–88, Future 73 · FUTURE-99 | [attack-options.js](../packages/rules/attack-options.js) | [future-shot.test.jsx](../apps/web/src/future-shot.test.jsx) |
| plasma-shot | Plasma-coated · Adjust only armor, preserve the confirmation target and split final damage | Future 73–74 · FUTURE-98 | [future-shot.js](../packages/rules/future-shot.js) | [future-shot.test.jsx](../apps/web/src/future-shot.test.jsx) |
| seeker-shot | Seeker · Apply one ranged bonus and spend Double Tap rounds on a miss | Future 73–74 | [attack-options.js](../packages/rules/attack-options.js) | [future-shot.test.jsx](../apps/web/src/future-shot.test.jsx) |
| future-suppression | Suppression · Spend the remaining five rounds and refresh carried weight immediately | Fallout 46–47, Core 122 · FALLOUT-56 | [firearms.js](../packages/rules/firearms.js) | [future-shot.test.jsx](../apps/web/src/future-shot.test.jsx) |
| brain-buster | Brain buster · Choose a primary end and roll the opposite die with light off-hand penalties after reload | Apocalypse 25–26 | [paired-attacks.js](../packages/rules/paired-attacks.js) | [brain-buster.test.jsx](../apps/web/src/brain-buster.test.jsx) |
| apocalypse-table | Postapocalyptic weapons · Verify five single-shot profiles, reserve lots and TU values | Apocalypse 25–26 · APOCALYPSE-15 | [apocalypse-gear.js](../packages/compendium/apocalypse-gear.js) | [apocalypse-ammo.test.js](../apps/web/src/apocalypse-ammo.test.js) |
| cartridge-costs | CO₂ and ammunition · Check charge limits, atomic stock costs, carried weight and Quick Reload | Apocalypse 25–26, Core 87,136 · APOCALYPSE-16 FALLOUT-56 | [apocalypse-ammo.js](../packages/rules/apocalypse-ammo.js) | [apocalypse-ammo.test.js](../apps/web/src/apocalypse-ammo.test.js) |
| apocalypse-fire | Single-shot weapons · Acquire, load, equip, fire, confirm and restore five weapon profiles with separate reserves | Apocalypse 25–26 · APOCALYPSE-15 APOCALYPSE-16 | [apocalypse-gear.jsx](../apps/web/src/views/apocalypse-gear.jsx) | [apocalypse-gear.test.jsx](../apps/web/src/apocalypse-gear.test.jsx) |
| debris-exposure | Irradiated debris · Apply the moderate source row, cover and personal protection independently of hit exposure | Apocalypse 14–15,25–26, Future 81–82 · FUTURE-56 APOCALYPSE-01 | [apocalypse-ammo.js](../packages/rules/apocalypse-ammo.js) | [apocalypse-ammo.test.js](../apps/web/src/apocalypse-ammo.test.js) |
| reload-disabled | Quick Reload · Spend one disabled move without losing HP and keep the action spent through reload | Core 87,136,142–143 · CORE-22 CORE-63 | [apocalypse-ammo.js](../packages/rules/apocalypse-ammo.js) | [apocalypse-gear.test.jsx](../apps/web/src/apocalypse-gear.test.jsx) |
| scratch-armor | Scratch-built armor · Check paired limbs, distinct materials, group caps, worst quality and Gear reload | Fallout 75–77 · FALLOUT-16 FALLOUT-57 | [scratch-armor.js](../packages/rules/scratch-armor.js) | [scratch-armor.test.jsx](../apps/web/src/scratch-armor.test.jsx) |
| historical-armor | Historical armor · Check eight profiles, acquisition, proficiency, speed and Defense after reload | Past 28 | [historical-armor.js](../packages/compendium/historical-armor.js) | [historical-armor.test.jsx](../apps/web/src/historical-armor.test.jsx) |
| shield-defense | Improvised shield · Stack Defense and penalties, check touch, storage and GM confirmation | Apocalypse 27 · APOCALYPSE-14 | [shield.js](../packages/rules/shield.js) | [shield.test.jsx](../apps/web/src/shield.test.jsx) |
| shield-hand | Improvised shield · Block occupied hands in Quick, Combat and Gear including ammunition expenditure | Apocalypse 27 · APOCALYPSE-14 | [paired-attacks.js](../packages/rules/paired-attacks.js) | [shield-attacks.test.jsx](../apps/web/src/shield-attacks.test.jsx) |
| silent-suit | Silent suit · Check prototype approval and competing Move Silently equipment bonuses | Future 75 | [skill-totals.js](../apps/web/src/skill-totals.js) | [prototype-armor.test.jsx](../apps/web/src/prototype-armor.test.jsx) |
| space-suit | Space combat suit · Check Powered proficiency, penalties and speed after reload | Future 75 · FUTURE-43 | [prototype-armor.js](../packages/rules/prototype-armor.js) | [prototype-armor.test.jsx](../apps/web/src/prototype-armor.test.jsx) |
| armor-gadgets | Chameleonic Surface and Gravlight Systems · Check PL limits, highest Hide bonus, Purchase DC, Defense, Dex, penalty and speed caps | Future 75, Future Tech 22 · FUTURE-39 | [prototype-armor.js](../packages/rules/prototype-armor.js) | [prototype-armor.test.jsx](../apps/web/src/prototype-armor.test.jsx) |
| knockout-blow | Knockout Blow · Check full-round eligibility, size, AP adjustments and automatic critical damage | Core 142,148 · FALLOUT-41 | [knockout-blow.js](../packages/rules/knockout-blow.js) | [knockout-blow.test.jsx](../apps/web/src/knockout-blow.test.jsx) |
| knockout-conversion | Nonlethal Force · Check native nonlethal profiles, lethal conversion and Investigator waiver | Core 108,148,182–184 · CORE-26 | [knockout-blow.js](../packages/rules/knockout-blow.js) | [knockout-blow.test.jsx](../apps/web/src/knockout-blow.test.jsx) |
| melee-aid | Aid Another · Check Defense 10, disabled action, scoped choice and adjusted roll | Core 149 | [aid-another.jsx](../apps/web/src/views/aid-another.jsx) | [aid-another.test.jsx](../apps/web/src/aid-another.test.jsx) |
| aid-oath | Improved Aid Another · Use the shared oath base and add each talent once | Core 29, Future 14 | [allegiances.js](../packages/rules/allegiances.js) | [aid-another.test.jsx](../apps/web/src/aid-another.test.jsx) |
| throw-range | Thrown explosive · Check Far Shot, range bands and the three landing diagrams | Core 149–150 | [thrown-explosive.js](../packages/rules/thrown-explosive.js) | [thrown-explosive.test.jsx](../apps/web/src/thrown-explosive.test.jsx) |
| throw-action | Thrown explosive · Distinguish close throws from ranged attacks, adjust with AP and resolve scatter | Core 142,149–150 | [thrown-explosive.jsx](../apps/web/src/views/thrown-explosive.jsx) | [thrown-explosive.test.jsx](../apps/web/src/thrown-explosive.test.jsx) |
| salvage-table | Salvage · Check all eight machine profiles and exact Search thresholds | Future 14 | [salvage.js](../packages/rules/salvage.js) | [salvage.test.jsx](../apps/web/src/salvage.test.jsx) |
| salvage-tech | Technosavant · Stack Skilled Salvager competence once and halve salvage time at level 8 | Future 33 | [salvage.js](../packages/rules/salvage.js) | [salvage.test.jsx](../apps/web/src/salvage.test.jsx) |
| salvage-wealth | Salvage · Retry after fresh work, take 10 or 20 and prevent duplicate awards | Future 14, Core 73 | [salvage.js](../packages/rules/salvage.js) | [salvage.test.jsx](../apps/web/src/salvage.test.jsx) |
| salvage-roll | Salvage · Resolve an adjusted Search check and persist Wealth on the sample | Future 14 | [salvage.js](../packages/rules/salvage.js) | [salvage.test.jsx](../apps/web/src/salvage.test.jsx) |
| sense-mutation | Sense Mutation · Resolve opposed Spot, disclosure tiers, adjustments and retry blocks | Apocalypse 59–60, Core 74 | [sense-mutation.js](../packages/rules/sense-mutation.js) | [sense-mutation.test.jsx](../apps/web/src/sense-mutation.test.jsx) |
| historical-reload | Quick Reload · Show weapon-specific actions in Gear and Combat across reload | Past 19 | [quick-reload.js](../packages/rules/quick-reload.js) | [quick-reload.test.jsx](../apps/web/src/quick-reload.test.jsx) |
| hunter-profiles | Hunter traps · Class level gates and all six trap profiles | Fallout 41 · FALLOUT-33 | [hunter-traps.js](../packages/rules/hunter-traps.js) | [hunter-traps.test.jsx](../apps/web/src/hunter-traps.test.jsx) |
| hunter-tracking | Hunter traps · Record, trigger, disable and reload independent traps | Fallout 41 · FALLOUT-33 | [hunter-traps.js](../packages/rules/hunter-traps.js) | [hunter-traps.test.jsx](../apps/web/src/hunter-traps.test.jsx) |
| hunter-group | Set Ambush · Roll once per creature for a group damage trap | Fallout 41 · FALLOUT-33 | [hunter-traps.js](../packages/rules/hunter-traps.js) | [hunter-traps.test.jsx](../apps/web/src/hunter-traps.test.jsx) |
| trailblazing | Trailblazing · Gate the class, take 10 or roll Survival and adjust journey time | Past 35 · PAST-01 | [trailblazing.js](../packages/rules/trailblazing.js) | [explorer-workflows.test.jsx](../apps/web/src/explorer-workflows.test.jsx) |
| mastercraft-grades | Mastercrafter · Preview grade costs and reload all three Craft and purchase DCs | Future 13 · FUTURE-97 | [workshop.js](../packages/rules/workshop.js) | [workshop.test.jsx](../apps/web/src/workshop.test.jsx) |
| fire-modes | Fire modes · Resolve firing options and area attacks | Core 80–82, 149–150, Fallout 46–47, Future 64 · CORE-65 FUTURE-35 | [firearms.js](../packages/rules/firearms.js) | [fire-modes.test.jsx](../apps/web/src/fire-modes.test.jsx) |
| firearm-range | Quick Attacks · Range, adjacency and firing modes | Core 96–98,149 | [attack-options.js](../packages/rules/attack-options.js) | [firearm-profiles.test.jsx](../apps/web/src/firearm-profiles.test.jsx) |
| class-eligibility | Entry checks · Prerequisite coverage across 46 advanced and prestige classes | Core 40–42 and campaign classes | [class-entry.js](../packages/compendium/class-entry.js) | [class-entry.test.js](../apps/web/src/class-entry.test.js) |
| class-awards | Action points · Compare level 3 and 4 awards and class exceptions | Core 20–35 and campaign classes | [advancement.js](../packages/rules/advancement.js) | [review-classes.test.js](../apps/web/src/review-classes.test.js) |
| explorer-entry | Expedition Explorer · Entry, class skills and bonus feat lists | Past 35–36 | [class-entry.js](../packages/rules/class-entry.js) | [review-classes.test.js](../apps/web/src/review-classes.test.js) |
| explorer-grants | Track and Endurance · Grant the features and language option at their class levels | Past 35–36 | [advanced-features.js](../packages/rules/advanced-features.js) | [advanced-features.test.js](../apps/web/src/advanced-features.test.js) |
| explorer-dodge | Uncanny Dodge · Upgrade and Defense exceptions | Past 35–36 | [defense.js](../packages/rules/defense.js) | [review-classes.test.js](../apps/web/src/review-classes.test.js) |
| explorer-mastery | Skill Mastery · Select distinct class skills and grant Sidekick | Past 35–36 | [advanced-features.js](../packages/rules/advanced-features.js) | [review-classes.test.js](../apps/web/src/review-classes.test.js) |
| explorer-sweep | Sweep · Distinguish Expedition and Ruins Explorer activations | Past 35–36 · PAST-01 | [supplement-activations.js](../packages/rules/supplement-activations.js) | [supplement-activations.test.js](../apps/web/src/supplement-activations.test.js) |
| explorer-stress | Skill Mastery · Take 10 under stress after reload | Past 36 | [class-effects.js](../packages/rules/class-effects.js) | [explorer-workflows.test.jsx](../apps/web/src/explorer-workflows.test.jsx) |
| explorer-language | Explorer grants · Track, Sweep +4 Spot and bonus language eligibility | Past 35–36 | [languages.js](../packages/rules/languages.js) | [explorer-workflows.test.jsx](../apps/web/src/explorer-workflows.test.jsx) |
| explorer-endurance | Endurance · Apply to listed checks and exclude shared protection | Core 83 | [weather.js](../packages/rules/weather.js) | [explorer-workflows.test.jsx](../apps/web/src/explorer-workflows.test.jsx) |
| explorer-sidekick | Sidekick · Leader score, level cap and replacement timing across reload | Past 19–20,35–36 · PAST-02 | [sidekick.js](../packages/rules/sidekick.js) | [explorer-workflows.test.jsx](../apps/web/src/explorer-workflows.test.jsx) |
| trait-selections | Starting traits · Distinct traits per species | Fallout 15–16 | [character-creation.js](../apps/web/src/character-creation.js) | [starting-traits.test.js](../apps/web/src/starting-traits.test.js) |
| armor-proficiency | Armor proficiency · Equipped Defense and skill penalties by proficiency | Core 80–81 · CORE-10 | [equipment.js](../apps/web/src/equipment.js) | [gear-resolution.test.jsx](../apps/web/src/gear-resolution.test.jsx) |
| armor-sequence | Armor training · Reject skipped prerequisites at creation | Core 80–81 | [starting-feats.js](../packages/rules/starting-feats.js) | [gear-resolution.test.jsx](../apps/web/src/gear-resolution.test.jsx) |
| powered-bonus | Soldier powered training · Light and medium prerequisites on a level award | Future 12 · FUTURE-95 | [level-awards.js](../packages/rules/level-awards.js) | [gear-resolution.test.jsx](../apps/web/src/gear-resolution.test.jsx) |
| action-boost | Action Boost · Separate the feat from the Daredevil feature | Core 174 • Future 12 | [special-rolls.js](../packages/rules/special-rolls.js) | [special-rolls.test.js](../apps/web/src/special-rolls.test.js) |
| craft-cybernetics | Craft Cybernetics · Availability, component cost, dual checks and retry | Future 13 | [workshop.js](../packages/rules/workshop.js) | [workshop.test.jsx](../apps/web/src/workshop.test.jsx) |
| mastercrafter | Mastercrafter · XP floor and prepayment, retry and Engineer reserve | Future 13,21–22 · FUTURE-97 | [workshop.js](../packages/rules/workshop.js) | [workshop.test.jsx](../apps/web/src/workshop.test.jsx) |
| thrifty-mechanic | Thrifty Mechanic · Parts cost, one-part floor and retry | Apocalypse 30,60 | [workshop.js](../packages/rules/workshop.js) | [workshop.test.jsx](../apps/web/src/workshop.test.jsx) |
| cyber-surgery | Cybernetic surgery · Procedure, fatigue and attachment capacity | Future 13 · FUTURE-96 | [cyber-surgery.js](../packages/rules/cyber-surgery.js) | [cyber-surgery.test.jsx](../apps/web/src/cyber-surgery.test.jsx) |
| cyber-eligibility | Technosavant · Prerequisites and repeat selection | Future 13 | [feat-preview.js](../packages/rules/feat-preview.js) | [feat-preview.test.js](../apps/web/src/feat-preview.test.js) |
| jack | Jack of All Trades · Untrained checks, rank restrictions and origin bans | Future 13 | [skills.js](../packages/compendium/skills.js) | [passive-skills.test.jsx](../apps/web/src/passive-skills.test.jsx) |
| feat-minima | Imported prerequisites · Constitution 13 and base attack +4 boundaries | Future 14,16 • Apocalypse 59 | [feat-preview.js](../packages/rules/feat-preview.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| imported-gates | Required feats · Check Combat Martial Arts and Great Fortitude | Future 14 • Apocalypse 59 | [feat-preview.js](../packages/rules/feat-preview.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| skill-gates | Required training · Ride, Repair and Diplomacy rank boundaries | Apocalypse 59–60 | [feat-preview.js](../packages/rules/feat-preview.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| mutation-gates | Mutation eligibility · Differentiate missing, known and conflicting mutations | Apocalypse 59 | [starting-feats.js](../packages/rules/starting-feats.js) | [feat-preview.test.js](../apps/web/src/feat-preview.test.js) |
| pinch | Nerve Pinch · Replace unarmed damage with paralysis after a failed target save | Future 14 | [feat-actions.js](../packages/rules/feat-actions.js) | [feat-actions.test.jsx](../apps/web/src/feat-actions.test.jsx) |
| oath | Oathbound · Primary pledge, aid, attacks, permanent loss and reselection | Future 14 • Core 29 | [allegiances.js](../packages/rules/allegiances.js) | [feat-actions.test.jsx](../apps/web/src/feat-actions.test.jsx) |
| ultra-save | Ultra Immune System · Hazard-specific Fortitude bonus | Future 16,210 | [character-totals.js](../packages/rules/character-totals.js) | [situational-abilities.test.jsx](../apps/web/src/pages/situational-abilities.test.jsx) |
| ultra-drain | Ultra Immune System · Convert drain to recoverable damage and save | Future 16 | [feat-actions.js](../packages/rules/feat-actions.js) | [feat-actions.test.jsx](../apps/web/src/feat-actions.test.jsx) |
| improvised | Fight with Anything · Remove the improvised penalty | Apocalypse 59 | [attack-options.js](../packages/rules/attack-options.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| mounted | Mounted Combat · Ride must beat the attack, including tie and reload checks | Apocalypse 59 | [activations.js](../packages/rules/activations.js) | [feat-actions.test.jsx](../apps/web/src/feat-actions.test.jsx) |
| exposure | Rad Soaker · Reduce exposure once and respect the greater protection | Apocalypse 59 • Future 81–82 | [feat-actions.js](../packages/rules/feat-actions.js) | [feat-actions.test.jsx](../apps/web/src/feat-actions.test.jsx) |
| armor-supply | Supply and helmets · Suit availability and per-suit equipment across reload | Fallout 73–75 | [inventory-profiles.js](../packages/compendium/inventory-profiles.js) | [gear-resolution.test.jsx](../apps/web/src/gear-resolution.test.jsx) |
| prototype-resolution | Prototype weapons · Plasma burst and Gauss damage versus shutdown across reload | Future Tech 19–21 · FUTURE-27 FUTURE-28 | [prototype-gear.js](../packages/rules/prototype-gear.js) | [gear-resolution.test.jsx](../apps/web/src/gear-resolution.test.jsx) |
| prototype-spend | Prototype expenditure · Stored gear, disabled action and attack blocks | Future Tech 20–21 · FUTURE-27 | [inventory-actions.js](../apps/web/src/inventory-actions.js) | [gear-resolution.test.jsx](../apps/web/src/gear-resolution.test.jsx) |
| manual-aging | Manual aging · Changing age leaves base scores intact | Core 36 · FUTURE-88 | [character-creation.jsx](../apps/web/src/pages/character-creation.jsx) | [review-core.test.jsx](../apps/web/src/review-core.test.jsx) |
| academic | Academic · Minimum age, skill overlap and Wealth | Core 33 | [occupation-options.js](../packages/rules/occupation-options.js) | [review-core.test.jsx](../apps/web/src/review-core.test.jsx) |
| CORE-64 | Occupation languages · Free named capabilities, paid ranks and Linguist | Core 27,33–34,71,74 · CORE-64 CORE-05 | [languages.js](../packages/rules/languages.js) | [occupation-languages.test.jsx](../apps/web/src/occupation-languages.test.jsx) |
| linguist-training | Linguist · Only paid speech or three purchased literacy ranks qualify after reload | Core 27,33–34 · CORE-05 CORE-64 | [talent-preview.js](../packages/rules/talent-preview.js) | [review-core.test.jsx](../apps/web/src/review-core.test.jsx) |
| class-review | Campaign class list · Class access, AP progression and Explorer features | Core 40–42 • Past 35–36 • Future 21–22 · FUTURE-09 PAST-02 | [advancement.js](../packages/rules/advancement.js) | [review-classes.test.js](../apps/web/src/review-classes.test.js) |
| FUTURE-95 | Soldier · Powered proficiency prerequisites | Core 166–167 • Future 12 • Fallout 17 · FUTURE-95 FALLOUT-35 | [advanced-bonus-feats.js](../packages/compendium/advanced-bonus-feats.js) | [feat-preview.test.js](../apps/web/src/feat-preview.test.js) |
| APOCALYPSE-13 | Mutation Damage Boost · Daily counters, hit, miss and reload | Apocalypse 59 · APOCALYPSE-13 | [unarmed.js](../packages/rules/unarmed.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| immunity | Mutation Immunity · Purchases and exchanges | Apocalypse 59,95–96 | [evolutionary.js](../packages/rules/evolutionary.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| salvage | Expert Scrounger and Shrewd Bargainer · Scoped Search and Diplomacy bonuses | Apocalypse 59–60,62–63 | [supplement-activations.js](../packages/rules/supplement-activations.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| soaker | Rad Soaker · Display exposure guidance before rolling | Apocalypse 59 | [overview.jsx](../apps/web/src/views/overview.jsx) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| FUTURE-02 | Technosavant · Craft and science prerequisites | Future 13 · FUTURE-02 | [feat-preview.js](../packages/rules/feat-preview.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| prototype-armor | Supply bands · Armor availability | Fallout 74–75 | [equipment-catalog.js](../packages/compendium/equipment-catalog.js) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| prototype-weapons | Prototype exceptions · Catalog profiles and reviewed equipment records | Future Tech 19–21,25 • Future 73–78 · FUTURE-26 FUTURE-27 FUTURE-28 FUTURE-36 FUTURE-37 FUTURE-38 FUTURE-39 FUTURE-40 FUTURE-41 FUTURE-42 | [equipment-catalog.js](../packages/compendium/equipment-catalog.js) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| CORE-58 | Total Defense · Cross-tab restrictions and next round | Core 136,138 • Fallout 91 · CORE-58 | [total-defense.js](../packages/rules/total-defense.js) | [total-defense.test.jsx](../apps/web/src/total-defense.test.jsx) |
| CORE-59 | Severe weather · Share only the applicable Survival bonus | Core 75,214 · CORE-59 | [weather.js](../packages/rules/weather.js) | [weather.test.jsx](../apps/web/src/weather.test.jsx) |
| CORE-60 | Patient recovery · Unaided round, hourly and daily checks | Core 132,142–143 · CORE-60 | [injury-recovery.js](../packages/rules/injury-recovery.js) | [injury-recovery.test.jsx](../apps/web/src/injury-recovery.test.jsx) |
| CORE-61 | Allegiances · Count new pledges after abandonment | Core 38 · CORE-61 | [allegiances.js](../packages/rules/allegiances.js) | [allegiances.test.jsx](../apps/web/src/allegiances.test.jsx) |
| CORE-63 | Remain Conscious · Stabilize and skip waking | Core 26,142 · CORE-63 | [injury-recovery.js](../packages/rules/injury-recovery.js) | [injury-recovery.test.jsx](../apps/web/src/injury-recovery.test.jsx) |
| FUTURE-94 | Intimidate · Defensive level check with Resolve | Future 25 • Core 65–66 · FUTURE-94 CORE-12 | [resist-intimidation.js](../packages/rules/resist-intimidation.js) | [resist-intimidation.test.jsx](../apps/web/src/views/resist-intimidation.test.jsx) |
| FALLOUT-02 | Mentats · Both percentile cutoffs | Drugs 1 · FALLOUT-02 | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| FALLOUT-43 | Sharpshooter · Past five increments | Fallout 19 · FALLOUT-43 | [attack-options.js](../packages/rules/attack-options.js) | [firearm-profiles.test.jsx](../apps/web/src/firearm-profiles.test.jsx) |
| FALLOUT-44 | Deathclaw armor · Legacy fit and restrictions | Fallout 75 · FALLOUT-44 | [armor-fitting.js](../packages/rules/armor-fitting.js) | [armor-fitting.test.jsx](../apps/web/src/armor-fitting.test.jsx) |
| FALLOUT-45 | Jet · Withdrawal ends on reuse or expiry | Fallout 52 • Drugs 1 · FALLOUT-45 | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| FALLOUT-46 | Fast Metabolism · Isolate hazard saves | Fallout 15 · FALLOUT-46 | [character-totals.js](../packages/rules/character-totals.js) | [armor-fitting.test.jsx](../apps/web/src/armor-fitting.test.jsx) |
| FALLOUT-47 | Fast Shot · Eligible targets within reach | Fallout 15 • Core 140 · FALLOUT-47 | [attack-options.js](../packages/rules/attack-options.js) | [attack-options.test.jsx](../apps/web/src/attack-options.test.jsx) |
| FALLOUT-48 | One Hander · Longarm and sidearm attacks | Fallout 15,62–63 · FALLOUT-48 | [paired-attacks.js](../packages/rules/paired-attacks.js) | [one-hander.test.jsx](../apps/web/src/one-hander.test.jsx) |
| CORE-03 | Dedicated skill budget · Creation and multiclass entry | Core 20,29 · CORE-03 | [character-creation.js](../packages/rules/character-creation.js) | [core-adjudications.test.jsx](../apps/web/src/core-adjudications.test.jsx) |
| CORE-16 | Shotgun profiles · Equipped stats and rate of fire | Core 97,101 · CORE-16 | [setting-profiles.js](../packages/compendium/setting-profiles.js) | [core-adjudications.test.jsx](../apps/web/src/core-adjudications.test.jsx) |
| CORE-17 | Dead Aim · Creation and level preview | Core 82–83,102 · CORE-17 | [feat-options.js](../packages/compendium/feat-options.js) | [core-adjudications.test.jsx](../apps/web/src/core-adjudications.test.jsx) |
| CORE-26 | Investigator · Disable Device and melee waiver | Core 59–60,182–184 · CORE-26 | [attack-options.js](../packages/rules/attack-options.js) | [core-adjudications.test.jsx](../apps/web/src/core-adjudications.test.jsx) |
| FALLOUT-08 | Rabid · Kill chains and Cleave choices | Fallout 16 • Core 82 · FALLOUT-08 | [attack-options.js](../packages/rules/attack-options.js) | [attack-options.test.jsx](../apps/web/src/attack-options.test.jsx) |
| FALLOUT-36 | Bonsai · Harvest timing and reload | Fallout 17 · FALLOUT-36 | [fallout-activations.js](../packages/rules/fallout-activations.js) | [situational-abilities.test.jsx](../apps/web/src/pages/situational-abilities.test.jsx) |
| FUTURE-08 | Open Arms · Odd levels and competence bonuses | Future 18 · FUTURE-08 | [supplement-activations.js](../packages/rules/supplement-activations.js) | [supplement-activations.test.js](../apps/web/src/supplement-activations.test.js) |
| FUTURE-20 | Uncanny Survival · Odd level Defense and expiry | Future 27 · FUTURE-20 | [supplement-activations.js](../packages/rules/supplement-activations.js) | [supplement-activations.test.js](../apps/web/src/supplement-activations.test.js) |
| FUTURE-91 | Neutrad Dependency · Exchange cost boundary | Future 207 · FUTURE-91 | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| FUTURE-92 | Ability Decay · Remove one selection and reload | Future 204 · FUTURE-92 | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| class-levels | Numeric class tables · All species and cumulative levels | Core 19,40–42 and published campaign tables | [advancement.js](../packages/rules/advancement.js) | [campaign-progression.test.js](../apps/web/src/campaign-progression.test.js) |
| species-reload | Species and actual levels · Save and reload | Core 19,40–42 and species records | [advancement.js](../packages/rules/advancement.js) | [campaign-progression.test.js](../apps/web/src/campaign-progression.test.js) |
| surgery | Kit access · Stored, carried and borrowed kits with or without feat | Core 75–76 · CORE-62 | [core-activations.js](../packages/rules/core-activations.js) | [medical-activation.test.js](../apps/web/src/medical-activation.test.js) |
| 490a-H1 | Specialized proficiency loss · Mutate, legacy and current saves | Core 83–84,90 • Fallout 16,19 · FALLOUT-51 | [mutate.js](../packages/rules/mutate.js) | [mutate.test.js](../apps/web/src/mutate.test.js) |
| 490a-H2 | Retained bite dependencies · Re-Evolution and independent bites | Future 204,206,210 • Apocalypse 95–96 | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| 490a-H3 | Patient chemistry · Shaman → Herbal Master | Fallout 16,30–31,39 · FALLOUT-32 FALLOUT-53 | [activations.js](../packages/rules/activations.js) | [hazard-workflows.test.jsx](../apps/web/src/pages/hazard-workflows.test.jsx) |
| 490a-H4 | Electrical massive damage · Combat and reload | Fallout 74 • Core 142,174 · CORE-56 | [damage.jsx](../apps/web/src/views/damage.jsx) | [hazard-workflows.test.jsx](../apps/web/src/pages/hazard-workflows.test.jsx) |
| 490a-H5 | Disabled action cost · Attack → finish or advance, reload | Core 26,132,142–143 · CORE-22 CORE-63 | [injury-recovery.js](../packages/rules/injury-recovery.js) | [mutation-attacks.test.jsx](../apps/web/src/mutation-attacks.test.jsx) |
| 490a-H6 | Load thresholds · Gear, attacks, Jump, Defense, speed, reload | Core 122 • Fallout 15,20 · FALLOUT-56 | [carrying.js](../packages/rules/carrying.js) | [load.test.jsx](../apps/web/src/load.test.jsx) |
| 490a-M1 | Weapon specialization · Level award and preview | Core 83–84,90 | [starting-feats.js](../packages/rules/starting-feats.js) | [mutate.test.js](../apps/web/src/mutate.test.js) |
| 490a-M1-combat | Specialized proficiency · Compare both save formats and a different weapon | Core 83–84,90 | [passives.js](../packages/rules/passives.js) | [one-hander.test.jsx](../apps/web/src/one-hander.test.jsx) |
| 490a-M1-ui | Weapon Focus picker · Progression | Core 90 | [level-awards.js](../packages/rules/level-awards.js) | [progression.test.jsx](../apps/web/src/views/progression.test.jsx) |
| 490a-M2 | Horns, Claws and Stinger · Attack selection, Tail exclusion | Future 205,207,208–209 | [unarmed.js](../packages/rules/unarmed.js) | [mutation-attacks.test.jsx](../apps/web/src/mutation-attacks.test.jsx) |
| 490a-M3 | Selected attack enhancement · Fangs, Focus, Damaging Mutation and acid | Future 204,206 • Apocalypse 95–96 | [unarmed.js](../packages/rules/unarmed.js) | [mutation-attacks.test.jsx](../apps/web/src/mutation-attacks.test.jsx) |
| 490a-M4 | Extreme cold · Weather and mutation exchange | Future 209 | [weather.js](../packages/rules/weather.js) | [hazard-workflows.test.jsx](../apps/web/src/pages/hazard-workflows.test.jsx) |
| 490a-M5 | Fear bonuses · Save, consume and preserve | Core 173 • Future 25 | [character-totals.js](../packages/rules/character-totals.js) | [hazard-workflows.test.jsx](../apps/web/src/pages/hazard-workflows.test.jsx) |
| 490a-M6 | Improved Knockout Punch · Unarmed full attack | Core 86 | [attack-options.jsx](../apps/web/src/views/attack-options.jsx) | [mutation-attacks.test.jsx](../apps/web/src/mutation-attacks.test.jsx) |
| 490a-V1 | Exterior rider · Contextual Reflex save | Apocalypse 24–39 | [overview.jsx](../apps/web/src/views/overview.jsx) | [hazard-workflows.test.jsx](../apps/web/src/pages/hazard-workflows.test.jsx) |
| 490a-D1 | Stacking reductions · Mitigation including fire | Fallout 18,52 • Core 177 · FALLOUT-55 | [damage.js](../packages/rules/damage.js) | [load.test.jsx](../apps/web/src/load.test.jsx) |
| helmet | Matching helmet · Gear and hazard saves | Fallout 73–75 · FALLOUT-17 | [armor-fitting.js](../packages/rules/armor-fitting.js) | [armor-fitting.test.jsx](../apps/web/src/armor-fitting.test.jsx) |
| longarms | Both hands required · Either pairing order | Core 99–100 · FALLOUT-48 FALLOUT-54 | [paired-attacks.js](../packages/rules/paired-attacks.js) | [one-hander.test.jsx](../apps/web/src/one-hander.test.jsx) |
| speed | Onboard speed · Drive and attacks | Core 83,157 | [vehicle-speed.js](../packages/rules/vehicle-speed.js) | [vehicle-speed.test.jsx](../apps/web/src/pages/vehicle-speed.test.jsx) |
| psycho | Psychotic · Dose and withdrawal | Fallout 19,52–53 · FALLOUT-52 | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| healing | Glowing One · Healing via inventory | Fallout 30–31 · FALLOUT-53 | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| chem | Flower Child · Active dose and recovery | Fallout 15,18 · FALLOUT-49 | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| death | Dead patients · Ordinary dose | Core 142,182 | [injury-recovery.js](../packages/rules/injury-recovery.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| perks | Fear the Reaper · Complication and current eligibility | Fallout 16,19 · FALLOUT-50 | [mutate.js](../packages/rules/mutate.js) | [mutate.test.js](../apps/web/src/mutate.test.js) |
| evolution | Hypersensitivity · Skill stacking and exchange | Future 207–208 | [passive-skills.js](../packages/rules/passive-skills.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| trust | Action Trust · Critical confirmation | Future 27 | [use-rolls.js](../apps/web/src/use-rolls.js) | [special-rolls.test.jsx](../apps/web/src/pages/special-rolls.test.jsx) |
| api | Read-only API · Catalog and rejected writes | Project policy | [server.js](../apps/api/server.js) | [read-only-api.test.js](../apps/web/src/read-only-api.test.js) |

## Adjudications

Each entry corresponds to the same ID in the campaign decisions. The local report includes the full ruling.

| Decision | Status | Scope | Implementation | Related suite |
|---|---|---|---|---|
| CORE-01 | partial | Include level one Strong Defense in the starting Defense breakdown | [character-creation.js](../apps/web/src/character-creation.js) | [creation-adjustments.test.js](../apps/web/src/creation-adjustments.test.js) |
| CORE-02 | partial | Verify Fast level 7 class Defense in advancement | [advancement.js](../packages/rules/advancement.js) | [advancement.test.js](../apps/web/src/advancement.test.js) |
| CORE-03 | partial | Compare Dedicated starting and multiclass budgets at INT +1 and −1 | [character-creation.js](../packages/rules/character-creation.js) | [core-adjudications.test.jsx](../apps/web/src/core-adjudications.test.jsx) |
| CORE-04 | partial | Spend AP for Second Wind and cap recovery at maximum HP | [core-activations.js](../packages/rules/core-activations.js) | [core-activations.test.js](../apps/web/src/core-activations.test.js) |
| CORE-05 | partial | Check purchased ranks for Linguist at promotion. Spoken and written roll totals still need assertions | [talent-preview.js](../packages/rules/talent-preview.js) | [talent-preview.test.js](../apps/web/src/talent-preview.test.js) |
| CORE-06 | manual | Set the rope escape DC from the binder check |  |  |
| CORE-07 | manual | Track short and ordinary forgery work times |  |  |
| CORE-08 | manual | Choose jump DC by distance and running start |  |  |
| CORE-09 | manual | Check aircraft specialization for pilot and weapon penalties |  |  |
| CORE-10 | partial | Apply armor penalties to Sleight of Hand and fast Ride checks | [skill-totals.js](../apps/web/src/skill-totals.js) | [skills.test.jsx](../apps/web/src/views/skills.test.jsx) |
| CORE-11 | partial | Offer the follow-up after damage with the player confirming a qualifying drop | [attack-options.jsx](../apps/web/src/views/attack-options.jsx) | [attack-options.test.jsx](../apps/web/src/attack-options.test.jsx) |
| CORE-12 | partial | Apply Confident to the defensive Intimidate level check | [resist-intimidation.js](../packages/rules/resist-intimidation.js) | [resist-intimidation.test.jsx](../apps/web/src/views/resist-intimidation.test.jsx) |
| CORE-13 | partial | Allow Fast Hero entry to Combat Martial Arts before BAB +1 | [starting-feats.js](../packages/rules/starting-feats.js) | [starting-feats.test.js](../apps/web/src/starting-feats.test.js) |
| CORE-14 | partial | Apply Far Shot range scaling, with Run movement and jump conditions checked separately | [attack-options.js](../packages/rules/attack-options.js) | [attack-options.test.jsx](../apps/web/src/attack-options.test.jsx) |
| CORE-15 | GM | Adjudicate requisition modifiers against the corrected example |  |  |
| CORE-16 | partial | Check equipped Benelli M4 and Mossberg profiles and Beretta M3P rate S | [setting-profiles.js](../packages/compendium/setting-profiles.js) | [core-adjudications.test.jsx](../apps/web/src/core-adjudications.test.jsx) |
| CORE-17 | partial | Check both Dead Aim requirements during creation and promotion preview | [feat-options.js](../packages/compendium/feat-options.js) | [core-adjudications.test.jsx](../apps/web/src/core-adjudications.test.jsx) |
| CORE-18 | manual | Look up known-number interception and detonator setup DCs |  |  |
| CORE-19 | manual | Price vehicle repairs by the inclusive damage bands |  |  |
| CORE-20 | manual | Account for movement and opportunity attacks when standing |  |  |
| CORE-21 | partial | Apply pair penalties and iterative attack reductions separately | [paired-attacks.js](../packages/rules/paired-attacks.js) | [paired-attacks.test.jsx](../apps/web/src/paired-attacks.test.jsx) |
| CORE-22 | partial | Track strenuous activity and record capped rest HP after confirming elapsed time | [rest-preview.js](../packages/rules/rest-preview.js) | [rest-preview.test.jsx](../apps/web/src/rest-preview.test.jsx) |
| CORE-23 | manual | Compare grapple size categories before starting a hold |  |  |
| CORE-24 | manual | Resolve an eight-foot vehicle gap in the lower DC band |  |  |
| CORE-25 | partial | Roll Improved Iron Fist and retain the bonus through the round | [core-activations.js](../packages/rules/core-activations.js) | [core-activations.test.js](../apps/web/src/core-activations.test.js) |
| CORE-26 | partial | Check Disable Device defaults to INT and Investigator 4 waives only the melee nonlethal penalty | [attack-options.js](../packages/rules/attack-options.js) | [core-adjudications.test.jsx](../apps/web/src/core-adjudications.test.jsx) |
| CORE-27 | GM | Determine Talk Down range from the speaker or relay |  |  |
| CORE-28 | reference only | Control Shape transformation timing belongs to the lycanthropy rules |  |  |
| CORE-29 | GM | Determine a Wealth reward from half the encounter level |  |  |
| CORE-30 | GM | Calculate party XP, including EL zero and fractional shares |  |  |
| CORE-31 | manual | Place the flashlight beam and account for adjacent illumination |  |  |
| CORE-32 | GM | Track choking sequences and cap total falling-object damage |  |  |
| CORE-33 | reference only | Shadow Slayer enemy selection is outside ordinary campaign progression |  |  |
| CORE-34 | manual | Track a shared pool for an authorized psionic class separately from Wild Talent | [setting-options.js](../packages/compendium/setting-options.js) |  |
| CORE-35 | reference only | Shadow Slayer healing and aura levels belong to the alternate class rules |  |  |
| CORE-36 | reference only | Divine scroll deciphering uses the magic guide |  |  |
| CORE-37 | reference only | Generic magic item save DC rounding yields to specific DCs |  |  |
| CORE-38 | reference only | Magical vest and staff use item-specific modifiers |  |  |
| CORE-39 | reference only | Lycanthropy allegiance changes require the curse rules |  |  |
| CORE-40 | reference only | Moreau creation is outside the playable campaign species |  |  |
| CORE-41 | manual | Apply the Flash-Bang purchase restriction when pricing gear |  |  |
| CORE-42 | manual | Deduct the listed cost for Sensitivity to Psychic Impressions if unlocked |  |  |
| CORE-43 | manual | Calculate Power Resistance from the manifesting Telepath level |  |  |
| CORE-44 | manual | Resolve Inflict Pain damage once per manifestation |  |  |
| CORE-45 | reference only | Aura Sight is an example excluded from the power list |  |  |
| CORE-46 | reference only | Darkvision uses the harmless spell save |  |  |
| CORE-47 | reference only | Aid temporary HP use the capped caster contribution |  |  |
| CORE-48 | reference only | Change Self disbelief requires interaction |  |  |
| CORE-49 | reference only | Halt Undead saves depend on intelligence |  |  |
| CORE-50 | reference only | Shield grants a shield bonus in the magic rules |  |  |
| CORE-51 | reference only | Mass Inflict Light Wounds has target-specific harmless qualifiers |  |  |
| CORE-52 | reference only | Raise Dead eligibility and spell loss use the spell description |  |  |
| CORE-53 | reference only | Shatter is excluded from selectable spells |  |  |
| CORE-54 | reference only | Resist Energy applies separately to each damage instance |  |  |
| CORE-55 | reference only | Resolve blindness for matching outsiders under the spell rules |  |  |
| CORE-56 | partial | Trigger massive damage at the exact threshold | [damage.js](../packages/rules/damage.js) | [damage.test.jsx](../apps/web/src/views/damage.test.jsx) |
| CORE-57 | partial | Resolve protection at impact before delaying HP loss | [damage.js](../packages/rules/damage.js) | [damage.test.jsx](../apps/web/src/views/damage.test.jsx) |
| CORE-58 | partial | Restrict action controls during Total Defense while preserving movement | [total-defense.js](../packages/rules/total-defense.js) | [total-defense.test.jsx](../apps/web/src/total-defense.test.jsx) |
| CORE-59 | partial | Use the highest applicable Survival bonus once | [weather.js](../packages/rules/weather.js) | [weather.test.jsx](../apps/web/src/weather.test.jsx) |
| CORE-60 | partial | Retry wake-up checks hourly with or without care | [injury-recovery.js](../packages/rules/injury-recovery.js) | [injury-recovery.test.jsx](../apps/web/src/injury-recovery.test.jsx) |
| CORE-61 | partial | Enforce creation limits and one new pledge per level | [allegiances.js](../packages/rules/allegiances.js) | [allegiances.test.jsx](../apps/web/src/allegiances.test.jsx) |
| CORE-62 | partial | Combine missing kit and missing feat penalties for Surgery | [medical-activation.js](../packages/rules/medical-activation.js) | [medical-activation.test.js](../apps/web/src/medical-activation.test.js) |
| CORE-63 | partial | Continue stabilization while conscious and preserve the unconscious option | [injury-recovery.js](../packages/rules/injury-recovery.js) | [injury-recovery.test.jsx](../apps/web/src/injury-recovery.test.jsx) |
| CORE-64 | partial | Separate free occupation languages from purchased training and Linguist prerequisites | [languages.js](../packages/rules/languages.js) | [occupation-languages.test.jsx](../apps/web/src/occupation-languages.test.jsx) |
| CORE-65 | partial | Deduct loaded ammunition once, preserve unknown loads and block shortages | [firearms.js](../packages/rules/firearms.js) | [fire-modes.test.jsx](../apps/web/src/fire-modes.test.jsx) |
| FALLOUT-01 | partial | Resolve individual reuse intervals and withdrawal events in Gear and Overview | [chem-effects.js](../packages/rules/chem-effects.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| FALLOUT-02 | partial | Exercise both Mentats profiles through dose expiry and check both addiction cutoffs | [inventory-profiles.js](../packages/compendium/inventory-profiles.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| FALLOUT-03 | manual | Place Bruisers last and order ties at the table |  |  |
| FALLOUT-04 | partial | Resolve critical threat changes and extra confirmation checks | [unarmed.js](../packages/rules/unarmed.js) | [unarmed.test.jsx](../apps/web/src/unarmed.test.jsx) |
| FALLOUT-05 | partial | Check retained natural dice on exposed attacks and skills | [jinxed.js](../packages/rules/jinxed.js) | [jinxed.test.jsx](../apps/web/src/jinxed.test.jsx) |
| FALLOUT-06 | partial | Cap addiction risk and separate timed penalties from benefits | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| FALLOUT-07 | GM | Track nearby radiation exposure and identify Vat Skin observers |  |  |
| FALLOUT-08 | partial | Exercise chained Rabid follow-ups and share one choice per hit with Cleave or Great Cleave | [attack-options.jsx](../apps/web/src/views/attack-options.jsx) | [attack-options.test.jsx](../apps/web/src/attack-options.test.jsx) |
| FALLOUT-09 | manual | Enter the final Intelligence score after resolving the species percentile and adjustment at the table | [character-creation.jsx](../apps/web/src/pages/character-creation.jsx) |  |
| FALLOUT-10 | partial | Build a starting hero and calculate ability and HP totals | [character-creation.js](../apps/web/src/character-creation.js) | [character-creation.test.jsx](../apps/web/src/pages/character-creation.test.jsx) |
| FALLOUT-11 | partial | Check Large starting weapon eligibility separately from reload quantities | [starting-equipment.js](../packages/compendium/starting-equipment.js) | [weapon-restrictions.test.jsx](../apps/web/src/weapon-restrictions.test.jsx) |
| FALLOUT-12 | partial | Apply Tribal starting skills and review Ghoul skill access | [character-creation.js](../apps/web/src/character-creation.js) | [character-creation.test.jsx](../apps/web/src/pages/character-creation.test.jsx) |
| FALLOUT-13 | partial | Verify the species summary shows Toughness and two choices. Confirm all three grants on save | [species-options.js](../apps/web/src/species-options.js) | [species-options.test.js](../apps/web/src/species-options.test.js) |
| FALLOUT-14 | partial | Check adjacency for the longarm attack penalty | [attack-options.js](../packages/rules/attack-options.js) | [firearm-profiles.test.jsx](../apps/web/src/firearm-profiles.test.jsx) |
| FALLOUT-15 | partial | Apply running Defense by attack type | [defense.js](../packages/rules/defense.js) | [defense-context.test.jsx](../apps/web/src/defense-context.test.jsx) |
| FALLOUT-16 | partial | Plan material and quality adjustments and record the suit | [scratch-armor.js](../packages/rules/scratch-armor.js) | [scratch-armor.test.jsx](../apps/web/src/scratch-armor.test.jsx) |
| FALLOUT-57 | partial | Add each special material penalty once per suit | [scratch-armor.js](../packages/rules/scratch-armor.js) | [scratch-armor.test.jsx](../apps/web/src/scratch-armor.test.jsx) |
| FALLOUT-17 | partial | Track matching helmet protection per powered suit | [armor-fitting.js](../packages/rules/armor-fitting.js) | [armor-fitting.test.jsx](../apps/web/src/armor-fitting.test.jsx) |
| FALLOUT-18 | manual | Use the corrected Buggy speed and Scouter capacity during play |  |  |
| FALLOUT-19 | partial | Check AK112 starting ammunition, with other cartridge variants reviewed separately | [starting-equipment.js](../packages/compendium/starting-equipment.js) | [starting-equipment.test.js](../apps/web/src/starting-equipment.test.js) |
| FALLOUT-20 | manual | Resolve Spasm effects and incendiary damage at the target |  |  |
| FALLOUT-21 | manual | SIG damage is in the profile. Resolve Super Mutant adaptation price, time and DC manually | [setting-profiles.js](../packages/compendium/setting-profiles.js) |  |
| FALLOUT-22 | GM | Leave missing T45LE data and incomplete footnotes unresolved for the table |  |  |
| FALLOUT-23 | partial | Apply Rad-X and Buffout effects, with Autodoc session limits tracked separately | [character-totals.js](../packages/rules/character-totals.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| FALLOUT-24 | GM | Resolve rad scorpion squeeze using its attack line |  |  |
| FALLOUT-25 | partial | Reduce eligible area damage for Hit the Deck and track Flexible movement separately | [damage.js](../packages/rules/damage.js) | [damage.test.jsx](../apps/web/src/views/damage.test.jsx) |
| FALLOUT-26 | partial | Roll the Way of the Fruit outcome after consumption | [fallout-activations.js](../packages/rules/fallout-activations.js) | [specialized-activations.test.js](../apps/web/src/specialized-activations.test.js) |
| FALLOUT-27 | manual | Apply Scribe work time and upgrades to the selected item |  |  |
| FALLOUT-28 | partial | Check the inherited second Weapon Focus for distinct Peacekeeper selections | [fallout-features.js](../packages/rules/fallout-features.js) | [fallout-features.test.js](../apps/web/src/fallout-features.test.js) |
| FALLOUT-29 | manual | Distinguish severe radiation damage from buildup before entering the total |  |  |
| FALLOUT-30 | manual | Creation limits are described in the class record. Apply value and tool kit limits at the table | [setting-options.js](../packages/compendium/setting-options.js) |  |
| FALLOUT-31 | partial | Apply Rule Through Fear to eligible allies | [fallout-activations.js](../packages/rules/fallout-activations.js) | [fallout-activations.test.js](../apps/web/src/fallout-activations.test.js) |
| FALLOUT-32 | partial | Spend powder and track the Herbal Master patient limit | [fallout-activations.js](../packages/rules/fallout-activations.js) | [fallout-activations.test.js](../apps/web/src/fallout-activations.test.js) |
| FALLOUT-33 | partial | Roll the selected trap profile for confirmed targets | [hunter-traps.js](../packages/rules/hunter-traps.js) | [hunter-traps.test.jsx](../apps/web/src/hunter-traps.test.jsx) |
| FALLOUT-34 | partial | Apply Intelligence Boost and check Deathclaw language access | [fallout-features.js](../packages/rules/fallout-features.js) | [fallout-features.test.js](../apps/web/src/fallout-features.test.js) |
| FALLOUT-35 | partial | Distinguish proficient and nonproficient powered armor effects | [skill-totals.js](../apps/web/src/skill-totals.js) | [skills.test.jsx](../apps/web/src/views/skills.test.jsx) |
| FALLOUT-36 | partial | Wait seven days per tree and bank each unrolled harvest | [fallout-activations.js](../packages/rules/fallout-activations.js) | [situational-abilities.test.jsx](../apps/web/src/pages/situational-abilities.test.jsx) |
| FALLOUT-37 | partial | Check Energy Weapons prerequisites in the advanced bonus feat preview | [advanced-bonus-feats.js](../packages/compendium/advanced-bonus-feats.js) | [feat-preview.test.js](../apps/web/src/feat-preview.test.js) |
| FALLOUT-38 | partial | Double the Hit Die component for Brutish Hulk | [advancement.js](../packages/rules/advancement.js) | [passive-totals.test.jsx](../apps/web/src/passive-totals.test.jsx) |
| FALLOUT-39 | partial | Include the exact one-fifth HP threshold for Die Hard | [character-totals.js](../packages/rules/character-totals.js) | [passive-totals.test.jsx](../apps/web/src/passive-totals.test.jsx) |
| FALLOUT-40 | partial | Combine Silent Death and critical damage multipliers | [unarmed.js](../packages/rules/unarmed.js) | [unarmed.test.jsx](../apps/web/src/unarmed.test.jsx) |
| FALLOUT-41 | partial | Automatically confirm eligible Heavy Handed threats | [attack-options.js](../packages/rules/attack-options.js) | [attack-options.test.jsx](../apps/web/src/attack-options.test.jsx) |
| FALLOUT-42 | partial | Separate dose expiration from addiction withdrawal and explicit crashes | [chem-effects.js](../packages/rules/chem-effects.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| FALLOUT-43 | partial | Reduce Sharpshooter penalties only past five increments | [attack-options.js](../packages/rules/attack-options.js) | [firearm-profiles.test.jsx](../apps/web/src/firearm-profiles.test.jsx) |
| FALLOUT-44 | partial | Record approval for fitted Deathclaw light armor per suit | [armor-fitting.js](../packages/rules/armor-fitting.js) | [armor-fitting.test.jsx](../apps/web/src/armor-fitting.test.jsx) |
| FALLOUT-45 | partial | End timed withdrawal on reuse or expiry | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| FALLOUT-46 | partial | Apply Fast Metabolism only to poison and radiation saves | [character-totals.js](../packages/rules/character-totals.js) | [armor-fitting.test.jsx](../apps/web/src/armor-fitting.test.jsx) |
| FALLOUT-47 | partial | Check Fast Shot reach and the round expenditure | [attack-options.js](../packages/rules/attack-options.js) | [attack-options.test.jsx](../apps/web/src/attack-options.test.jsx) |
| FALLOUT-48 | partial | Apply One Hander to longarms independent of wielder size | [paired-attacks.js](../packages/rules/paired-attacks.js) | [one-hander.test.jsx](../apps/web/src/one-hander.test.jsx) |
| FALLOUT-49 | partial | Multiply Flower Child with chemical traits before rounding | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| FALLOUT-50 | partial | Gate Fear the Reaper on current prerequisites and the complication | [mutate.js](../packages/rules/mutate.js) | [mutate.test.js](../apps/web/src/mutate.test.js) |
| FALLOUT-51 | partial | Check retained dependencies including specialized proficiencies | [mutate.js](../packages/rules/mutate.js) | [mutate.test.js](../apps/web/src/mutate.test.js) |
| FALLOUT-52 | partial | Adjust Psycho magnitudes and withdrawal independently of timers | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| FALLOUT-53 | partial | Reduce rolled and full chemical healing before the HP cap | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| FALLOUT-54 | partial | Block longarm and shotgun pairs in either hand | [paired-attacks.js](../packages/rules/paired-attacks.js) | [one-hander.test.jsx](../apps/web/src/one-hander.test.jsx) |
| FALLOUT-55 | partial | Stack eligible one-hit reductions and exclude fire for Hide of Scars | [damage.js](../packages/rules/damage.js) | [load.test.jsx](../apps/web/src/load.test.jsx) |
| FALLOUT-56 | partial | Apply known load, speed, attack restrictions and storage | [carrying.js](../packages/rules/carrying.js) | [load.test.jsx](../apps/web/src/load.test.jsx) |
| FUTURE-01 | reference only | PL 9 singularity shield uses the corrected Defense values |  |  |
| FUTURE-02 | partial | Check Craft Cybernetics with Core specialty names and missing life sciences ranks | [feat-preview.js](../packages/rules/feat-preview.js) | [feat-preview.test.js](../apps/web/src/feat-preview.test.js) |
| FUTURE-03 | manual | Adjust gadget price and power point cost per selection |  |  |
| FUTURE-04 | manual | Calculate the Fragile HP floor from original durability |  |  |
| FUTURE-05 | manual | Use the minimum expression result for Minimized Variables |  |  |
| FUTURE-06 | reference only | Apply the Flechette Rifle falloff using its own range increments |  |  |
| FUTURE-07 | manual | Set Superlube Balance DC when leaving a coated square |  |  |
| FUTURE-08 | partial | Check odd levels and competence stacking | [supplement-activations.js](../packages/rules/supplement-activations.js) | [supplement-activations.test.js](../apps/web/src/supplement-activations.test.js) |
| FUTURE-09 | partial | Engineer entry checks five versus six electronic Craft ranks | [class-entry.js](../packages/compendium/class-entry.js) | [review-classes.test.js](../apps/web/src/review-classes.test.js) |
| FUTURE-10 | manual | Track each active weapon reconfiguration penalty |  |  |
| FUTURE-11 | partial | Resolve ordinary Lore without a die when taking 10 | [supplement-activations.js](../packages/rules/supplement-activations.js) | [specialized-activations.test.js](../apps/web/src/specialized-activations.test.js) |
| FUTURE-12 | reference only | Read passenger figures as maximum capacity |  |  |
| FUTURE-13 | reference only | Calculate ship weapon and defense system caps separately |  |  |
| FUTURE-14 | reference only | Identify the PL 9 generator and stabilizer as one component |  |  |
| FUTURE-15 | reference only | Resolve starship Sideswipe with opposed and size-adjusted checks |  |  |
| FUTURE-16 | reference only | End tactical orders and targeting interference at the next crew turn |  |  |
| FUTURE-17 | reference only | Round Reroute Power shield Hit Dice down |  |  |
| FUTURE-18 | manual | Adjust Space Suitable armor without inventing a Dexterity cap |  |  |
| FUTURE-19 | partial | Suspend only Dodge for the duration of Fortune’s Favor | [defense.js](../packages/rules/defense.js) | [defense-context.test.jsx](../apps/web/src/defense-context.test.jsx) |
| FUTURE-20 | partial | Verify odd level Defense. Elapsed time rounding remains manual | [supplement-activations.js](../packages/rules/supplement-activations.js) | [supplement-activations.test.js](../apps/web/src/supplement-activations.test.js) |
| FUTURE-21 | GM | Choose Fallout Barter or opposed Wealth once per transaction |  |  |
| FUTURE-22 | reference only | Apply the Ranger escort missile and communication loadout |  |  |
| FUTURE-23 | partial | Add +4 to base ammunition purchase DC and confirm material | [special-ammunition.js](../packages/rules/special-ammunition.js) | [special-ammunition.test.jsx](../apps/web/src/special-ammunition.test.jsx) |
| FUTURE-24 | GM | Decide access to the Celebrity package before applying its Wealth floor |  |  |
| FUTURE-25 | reference only | Resolve Displacement Wand self-use and melee touch attacks |  |  |
| FUTURE-26 | reference only | Hellgel remains PL 8 despite its corrected license (Future Tech p. 25, FUTURE-26) | [future-tech-player-advanced-gear.json](../rules/converted/future-tech-player-advanced-gear.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-27 | partial | Check the distinct PL 7 plasma grenade catalog profile and five-foot burst. Targets save separately (Future Tech pp. 20–21, FUTURE-27) | [equipment-catalog.js](../packages/compendium/equipment-catalog.js) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-28 | partial | The prototype catalog distinguishes double damage from shutdown. Resolve the target save manually (Future Tech pp. 19–20, FUTURE-28) | [equipment-catalog.js](../packages/compendium/equipment-catalog.js) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-29 | manual | Price an integrated weapon separately from its host armor |  |  |
| FUTURE-30 | manual | Recalculate only the armor weight for Ultralight Composition |  |  |
| FUTURE-31 | manual | Resolve stun mode without adding weapon damage |  |  |
| FUTURE-32 | reference only | Read explosive columns in radius, save and range order |  |  |
| FUTURE-33 | manual | Resolve concussion grenade radius and nonlethal damage |  |  |
| FUTURE-34 | manual | Keep EMP equipment effects separate from the damage save |  |  |
| FUTURE-35 | partial | Spend two rounds on the OICW setting. Confirm the weapon configuration. | [firearms.js](../packages/rules/firearms.js) | [fire-modes.test.jsx](../apps/web/src/fire-modes.test.jsx) |
| FUTURE-36 | partial | Confirm immunity and sequential saves per target. Track stun separately (Future pp. 73–74, FUTURE-36) | [future-grenades.js](../packages/rules/future-grenades.js) | [future-grenades.test.jsx](../apps/web/src/future-grenades.test.jsx) |
| FUTURE-37 | partial | PL 7 plasma pistol uses Licensed (+1), DC 17 and standard power packs | [pl7-firearms.js](../packages/rules/pl7-firearms.js) | [pl7-firearms.test.jsx](../apps/web/src/pl7-firearms.test.jsx) |
| FUTURE-38 | partial | Advance once per round. Confirm exposure, organic material and saves at each turn start (Future pp. 73–74, FUTURE-38) | [future-grenades.js](../packages/rules/future-grenades.js) | [future-grenades.test.jsx](../apps/web/src/future-grenades.test.jsx) |
| FUTURE-39 | partial | Use one highest Hide bonus on approved PL 7 armor | [prototype-armor.js](../packages/rules/prototype-armor.js) | [prototype-armor.test.jsx](../apps/web/src/prototype-armor.test.jsx) |
| FUTURE-40 | partial | Confirm PL 7 ranged eligibility, settle trade and apply firing Listen DC only (Future p. 74, FUTURE-40) | [sound-suppressor.js](../packages/rules/sound-suppressor.js) | [sound-suppressor.test.jsx](../apps/web/src/sound-suppressor.test.jsx) |
| FUTURE-41 | reference only | The PL 8 psionic grenade requires independent saves if used outside the standard ceiling (Future p. 77, FUTURE-41) | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-42 | reference only | PL 8 Boost Armor exceeds the ceiling. Its +10 feet follows the printed speed (Future p. 78, FUTURE-42) | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-43 | partial | Apply Powered proficiency to the Space combat suit. Boost Armor remains PL 8 reference | [prototype-armor.js](../packages/rules/prototype-armor.js) | [prototype-armor.test.jsx](../apps/web/src/prototype-armor.test.jsx) |
| FUTURE-44 | reference only | Use Large ship software pricing |  |  |
| FUTURE-45 | reference only | Use standard missile range rules for internal bursts |  |  |
| FUTURE-46 | reference only | Pool ship shields before applying damage |  |  |
| FUTURE-47 | reference only | Use the Light Freighter tactical speed |  |  |
| FUTURE-48 | reference only | Use the Flagship fire-linked plasma cannons |  |  |
| FUTURE-49 | reference only | Keep the Fortress Ship and loadout at PL 8 |  |  |
| FUTURE-50 | reference only | Treat colony CHE launchers as fire-linked |  |  |
| FUTURE-51 | reference only | Use PL 8 for Vrusk and Yazirian ship templates |  |  |
| FUTURE-52 | manual | Track hourly thin and thick atmosphere saves |  |  |
| FUTURE-53 | manual | Track vacuum Constitution checks separately from suffocation |  |  |
| FUTURE-54 | manual | Change falling damage dice by gravity while preserving the cap |  |  |
| FUTURE-55 | manual | Apply Zero-G Training skill exceptions in zero gravity |  |  |
| FUTURE-56 | GM | Select radiation exposure from Core with separate Future sources |  |  |
| FUTURE-57 | manual | Track the Medifreeze delay before resuming dying checks |  |  |
| FUTURE-58 | GM | Determine Biofabricator bypass and shutdown outcomes |  |  |
| FUTURE-59 | manual | Track the Colossal Dependent interval |  |  |
| FUTURE-60 | reference only | Use one save sequence for combined fictional treatment |  |  |
| FUTURE-61 | reference only | Determine the fictional nanocolony conflict target and result |  |  |
| FUTURE-62 | reference only | Apply the pilot Dexterity bonus to Tempest |  |  |
| FUTURE-63 | reference only | Use Gargantuan siege frame slot distribution |  |  |
| FUTURE-64 | reference only | Price the first slot on an existing body part |  |  |
| FUTURE-65 | reference only | Split metabot damage and allocate remainders in order |  |  |
| FUTURE-66 | reference only | Apply Mass Shields to the listed attack types |  |  |
| FUTURE-67 | reference only | Use the four corrected mecha weapon damage expressions |  |  |
| FUTURE-68 | reference only | Apply Shock Tether and Venom prices, range and restrictions |  |  |
| FUTURE-69 | reference only | Separate Radiation Beam save DC from sickness severity |  |  |
| FUTURE-70 | reference only | Use the corrected near-light travel speed |  |  |
| FUTURE-71 | reference only | Base time dilation on the stated percentage |  |  |
| FUTURE-72 | reference only | Allocate starship moves and attacks under ship actions |  |  |
| FUTURE-73 | reference only | Choose installed Destroyer and Heavy Transport weapons |  |  |
| FUTURE-74 | reference only | Read Cruiser and Battleship battery sizes from loadouts |  |  |
| FUTURE-75 | reference only | Include Battle Cruiser point defense |  |  |
| FUTURE-76 | reference only | Apply the Colossal autopilot equipment bonus |  |  |
| FUTURE-77 | reference only | Use the defensive system assembly Craft DC |  |  |
| FUTURE-78 | reference only | Classify the null mine as PL 9 |  |  |
| FUTURE-79 | reference only | Apply the maser purchase modifier to its designated variant |  |  |
| FUTURE-80 | reference only | Use the Hoverbus top speed |  |  |
| FUTURE-81 | reference only | Price a Huge Megatanium mecha frame |  |  |
| FUTURE-82 | reference only | Use the NKP Puma military restriction |  |  |
| FUTURE-83 | reference only | Track uninterrupted Advanced Diagnostics repair time |  |  |
| FUTURE-84 | reference only | Include scent on Nerve Web and Class IX |  |  |
| FUTURE-85 | reference only | Resolve sundering only against the extended mounted weapon |  |  |
| FUTURE-86 | reference only | Exclude damaging attacks from the Microbot profile |  |  |
| FUTURE-87 | reference only | Limit Intruder attacks by functional claws and attack count |  |  |
| FUTURE-88 | partial | Preview cumulative Human adjustments and record them separately | [physical-details.js](../packages/rules/physical-details.js) | [review-core.test.jsx](../apps/web/src/review-core.test.jsx) |
| FUTURE-89 | reference only | Weren are outside ordinary 2277 character creation |  |  |
| FUTURE-90 | partial | Price Elasticity in the Re-Evolution budget | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| FUTURE-91 | partial | Removing Neutrad Dependency costs exactly 6 MP | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| FUTURE-92 | partial | Remove one Ability Decay for 4 MP and retain the other on reload | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| FUTURE-93 | partial | Count Ruins Explorer Evasion toward talent prerequisites | [talent-preview.js](../packages/rules/talent-preview.js) | [talent-preview.test.js](../apps/web/src/talent-preview.test.js) |
| FUTURE-94 | partial | Apply Resolve to the defensive level check | [resist-intimidation.js](../packages/rules/resist-intimidation.js) | [resist-intimidation.test.jsx](../apps/web/src/views/resist-intimidation.test.jsx) |
| FUTURE-95 | partial | Check both prerequisites for Soldier powered armor proficiency | [advanced-bonus-feats.js](../packages/compendium/advanced-bonus-feats.js) | [feat-preview.test.js](../apps/web/src/feat-preview.test.js) |
| FUTURE-96 | partial | Resolve one cybernetic injury per operation | [cyber-surgery.js](../packages/rules/cyber-surgery.js) | [cyber-surgery.test.jsx](../apps/web/src/cyber-surgery.test.jsx) |
| FUTURE-97 | partial | Pay Mastercrafter XP once per project | [workshop.js](../packages/rules/workshop.js) | [workshop.test.jsx](../apps/web/src/workshop.test.jsx) |
| FUTURE-98 | partial | Assign odd plasma-coated damage to ballistic before target resistance | [future-shot.js](../packages/rules/future-shot.js) | [future-shot.test.jsx](../apps/web/src/future-shot.test.jsx) |
| FUTURE-99 | partial | Require two damage dice for Skip Shot from either source | [attack-options.js](../packages/rules/attack-options.js) | [future-shot.test.jsx](../apps/web/src/future-shot.test.jsx) |
| FUTURE-100 | partial | Split rod damage before resistance with odd points to bludgeoning | [concussion.js](../packages/rules/concussion.js) | [gravity-weapons.test.jsx](../apps/web/src/gravity-weapons.test.jsx) |
| FUTURE-101 | partial | Use the GM-confirmed distance to the solid surface for impact | [concussion.js](../packages/rules/concussion.js) | [concussion.test.jsx](../apps/web/src/concussion.test.jsx) |
| FUTURE-102 | partial | Offer standard attacks only for rifle and snare after prototype approval | [attack-options.js](../packages/rules/attack-options.js) | [gravity-weapons.test.jsx](../apps/web/src/gravity-weapons.test.jsx) |
| APOCALYPSE-01 | GM | Determine total cover and remaining radiation exposure |  |  |
| APOCALYPSE-02 | partial | Grant Lawbringer goods at entry and after allegiance review | [advanced-features.js](../packages/rules/advanced-features.js) | [advanced-features.test.js](../apps/web/src/advanced-features.test.js) |
| APOCALYPSE-03 | partial | Grant Development and MP at Evolutionary level ten | [advanced-features.js](../packages/rules/advanced-features.js) | [advanced-features.test.js](../apps/web/src/advanced-features.test.js) |
| APOCALYPSE-04 | partial | Compare all ten Salvager Defense and Reputation values and multiclass projections with the baseline | [campaign-rules.js](../packages/compendium/campaign-rules.js) | [campaign-progression.test.js](../apps/web/src/campaign-progression.test.js) |
| APOCALYPSE-05 | partial | Check Road Warrior base attack and multiclass sums across levels. Iterative display still needs coverage | [advancement.js](../packages/rules/advancement.js) | [campaign-progression.test.js](../apps/web/src/campaign-progression.test.js) |
| APOCALYPSE-06 | partial | Require Expert Scrounger and eight Search ranks for Salvager | [class-entry.js](../packages/rules/class-entry.js) | [class-entry.test.js](../apps/web/src/class-entry.test.js) |
| APOCALYPSE-07 | GM | Resolve random mutation results 63 and 64 |  |  |
| APOCALYPSE-08 | partial | Check Thick Hide cost and Defense separately from Trip Attack | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| APOCALYPSE-09 | manual | Track game-profile drain after Strength reaches zero |  |  |
| APOCALYPSE-10 | manual | Recalculate cargo allowance after stripping a frame |  |  |
| APOCALYPSE-11 | GM | Set local TU values and negotiate a single Barter adjustment |  |  |
| APOCALYPSE-12 | partial | Offer both eligible Salvager exotic proficiencies | [advanced-bonus-feats.js](../packages/compendium/advanced-bonus-feats.js) | [feat-preview.test.js](../apps/web/src/feat-preview.test.js) |
| APOCALYPSE-13 | partial | Track a daily allowance per boosted mutation, including misses | [unarmed.js](../packages/rules/unarmed.js) | [review-feats.test.js](../apps/web/src/review-feats.test.js) |
| APOCALYPSE-14 | partial | Stack held shield Defense and penalties with worn armor | [shield.js](../packages/rules/shield.js) | [shield.test.jsx](../apps/web/src/shield.test.jsx) |
| APOCALYPSE-15 | partial | Use one internal shot for the Dirty gun and Disc shooter | [apocalypse-gear.js](../packages/compendium/apocalypse-gear.js) | [apocalypse-ammo.test.js](../apps/web/src/apocalypse-ammo.test.js) |
| APOCALYPSE-16 | partial | Keep the Tire shredder full-round load and separate cartridge changes | [apocalypse-ammo.js](../packages/rules/apocalypse-ammo.js) | [apocalypse-ammo.test.js](../apps/web/src/apocalypse-ammo.test.js) |
| PAST-01 | partial | Grant Sweep once before Trailblazing | [advanced-features.js](../packages/rules/advanced-features.js) | [advanced-features.test.js](../apps/web/src/advanced-features.test.js) |
| PAST-02 | partial | Compare Expedition Explorer level 10 Defense and Reputation with the baseline. Verify Sidekick separately | [campaign-rules.js](../packages/compendium/campaign-rules.js) | [campaign-progression.test.js](../apps/web/src/campaign-progression.test.js) |
| PAST-03 | partial | Distinguish Expedition Explorer from Ruins Explorer during progression | [advanced-features.js](../packages/rules/advanced-features.js) | [advanced-features.test.js](../apps/web/src/advanced-features.test.js) |
| PAST-04 | reference only | Keep divine Past Shaman outside the Fallout Shaman selection |  |  |
| PAST-05 | reference only | Use the Sorcerer capstone Drakebreath damage and daily limit |  |  |
| PAST-06 | reference only | Resolve grappling lines cut by the shipboard attack result |  |  |
| PAST-07 | reference only | Resolve naval Dash against the listed ship speed |  |  |
| PAST-08 | reference only | Apply Durable Invention use and operation rules |  |  |
| PAST-09 | reference only | Keep Shadowmoth Plague and Crawling Carpet as summaries |  |  |
| PAST-10 | reference only | Use Treat Injury for Spike Stones recovery |  |  |
| PAST-11 | reference only | Use the worked Scientist discovery progression |  |  |
| DRUGS-01 | partial | Roll addiction once on each dose with a listed risk | [chem-effects.js](../packages/rules/chem-effects.js) | [chem-effects.test.js](../apps/web/src/chem-effects.test.js) |
| DRUGS-02 | partial | Track daily recovery, medical care and Fixer | [chem-effects.js](../packages/rules/chem-effects.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| DRUGS-03 | partial | Track Voodoo Plus pools and crashes separately | [chem-effects.js](../packages/rules/chem-effects.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| DRUGS-04 | partial | Apply Psycho reduction across damage types and check Rad-X timing separately | [damage.js](../packages/rules/damage.js) | [damage.test.jsx](../apps/web/src/views/damage.test.jsx) |
| DRUGS-05 | manual | Check recipe Lab or Kit access separately from the ten-rank penalty waiver |  |  |
| DRUGS-06 | partial | Apply Chamelion to Hide without granting concealment | [inventory-profiles.js](../packages/compendium/inventory-profiles.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
| DRUGS-07 | partial | Resolve Berry Mentats and Med-X after GM stock approval | [inventory-profiles.js](../packages/compendium/inventory-profiles.js) | [character-sheet-consumables.test.jsx](../apps/web/src/pages/character-sheet-consumables.test.jsx) |
