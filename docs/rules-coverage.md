# Rules coverage matrix

This index maps the 2277 compendium to the sheet. Counts describe passages, not individual rules or a percentage of correctness. A single passage can contain several exceptions. Only a passing named scenario earns **tested** status in the [local report](../reports/rules-coverage.csv) after `npm run verify`.

**Partial** identifies a related implementation and test suite. **Manual** means a player tracks the result. **GM** requires adjudication. **Reference only** covers material outside the sheet workflow. **Unimplemented** indicates a known missing behavior. **Unverified** needs further review. Section classifications inherit from the nearest mapped heading. They are triage notes and do not establish campaign rulings.

See the [review backlog](rules-backlog.md), [campaign decisions](rules-adjudication-questions.md) and [verification workflow](../README.md#rules-regression-workflow). Regenerate this index with `npm run coverage:update`.

## Rendered guides

| Guide | Passages | partial | manual | GM | reference only | unimplemented | unverified | Scenarios |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [campaign](/compendium/guide-campaign.html) · Campaign selection and permissions | 182 | 33 | 1 | 80 | 68 | 0 | 0 | 1 |
| [characters](/compendium/guide-characters.html) · Create, save and reload | 568 | 399 | 61 | 46 | 62 | 0 | 0 | 6 |
| [advancement](/compendium/guide-advancement.html) · Progression and level review | 152 | 88 | 0 | 64 | 0 | 0 | 0 | 4 |
| [classes](/compendium/guide-classes.html) · Class entry, awards and activations | 2019 | 1212 | 72 | 22 | 713 | 0 | 0 | 7 |
| [skills](/compendium/guide-skills.html) · Skill list, quick skills and checks | 775 | 563 | 50 | 162 | 0 | 0 | 0 | 3 |
| [feats](/compendium/guide-feats.html) · Creation, advancement and feat effects | 564 | 411 | 74 | 21 | 58 | 0 | 0 | 8 |
| [combat](/compendium/guide-combat.html) · Combat, Overview and round tracking | 332 | 184 | 68 | 80 | 0 | 0 | 0 | 7 |
| [weapons](/compendium/guide-weapons.html) · Gear, attacks and full attacks | 877 | 414 | 288 | 151 | 24 | 0 | 0 | 5 |
| [equipment](/compendium/guide-equipment.html) · Catalog, inventory and use | 1112 | 73 | 664 | 375 | 0 | 0 | 0 | 1 |
| [armor](/compendium/guide-armor.html) · Gear, Defense, hazard saves and damage | 219 | 43 | 76 | 66 | 34 | 0 | 0 | 4 |
| [trade](/compendium/guide-trade.html) · Barter, Wealth and negotiation | 228 | 22 | 159 | 47 | 0 | 0 | 0 | 0 |
| [health](/compendium/guide-health.html) · Exposure, conditions, treatment and recovery | 385 | 244 | 51 | 90 | 0 | 0 | 0 | 12 |
| [mutations](/compendium/guide-mutations.html) · Eligibility, purchases, exchanges and effects | 440 | 255 | 153 | 21 | 11 | 0 | 0 | 6 |
| [vehicles](/compendium/guide-vehicles.html) · Onboard actions and chases | 651 | 31 | 526 | 94 | 0 | 0 | 0 | 2 |
| [machines](/compendium/guide-machines.html) · Implants, robots and mecha | 1223 | 0 | 703 | 346 | 174 | 0 | 0 | 0 |
| [space](/compendium/guide-space.html) · Starships and encounters | 2231 | 0 | 1154 | 1077 | 0 | 0 | 0 | 0 |
| [magic](/compendium/guide-magic.html) · Reference in 2277 | 542 | 0 | 0 | 0 | 542 | 0 | 0 | 0 |

## Individual passage reviews

The review started with 566 unclassified passages at `0e5875b`. Four outdated notes were incorporated into existing class descriptions. Three fragments of a Tri-staff table became one row. The [review report](../reports/reviewed-passages.csv) gives each remaining passage, its decision and any related code or tests. These decisions take priority over inherited headings.

| Guide | Reviewed | partial | manual | GM | reference only | unimplemented | unverified |
|---|---:|---:|---:|---:|---:|---:|---:|
| armor | 27 | 6 | 10 | 1 | 10 | 0 | 0 |
| campaign | 37 | 0 | 1 | 11 | 25 | 0 | 0 |
| characters | 14 | 5 | 5 | 1 | 3 | 0 | 0 |
| classes | 305 | 18 | 8 | 4 | 275 | 0 | 0 |
| combat | 5 | 2 | 3 | 0 | 0 | 0 | 0 |
| feats | 97 | 25 | 14 | 0 | 58 | 0 | 0 |
| weapons | 75 | 2 | 36 | 13 | 24 | 0 | 0 |
| Total | 560 | 58 | 77 | 30 | 395 | 0 | 0 |

## Named regression scenarios

The 490a cases address the audit of commit `490a0a5`. Each row identifies the path exercised and its source. The [scenario definitions](../scripts/rules-scenarios.js) specify which test titles must pass. The [test inventory](regression-cases.json) also protects each individual test and parameter case across the suite.

| Case | Subject and path | Source | Implementation | Regression |
|---|---|---|---|---|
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
| CORE-22 | manual | Track strenuous actions and complete bed rest separately from ordinary movement |  |  |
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
| FALLOUT-16 | manual | Calculate material and quality adjustments for a scratch-built suit |  |  |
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
| FALLOUT-33 | manual | Select the Hunter trap damage by target count |  |  |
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
| FUTURE-23 | manual | Apply the nanoround purchase DC modifier |  |  |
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
| FUTURE-35 | manual | Expense two rounds for the OICW burst setting |  |  |
| FUTURE-36 | manual | Use a 15-foot burst with sequential saves and respect stun immunity (Future pp. 73–74, FUTURE-36) | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-37 | GM | PL 7 plasma pistol approval uses Licensed (+1), DC 17 and standard power packs (Future pp. 73–74, FUTURE-37) | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-38 | manual | Apply the cloud to living creatures and organic materials. Roll Reflex each affected turn for half (Future pp. 73–74, FUTURE-38) | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-39 | manual | Apply one highest Hide bonus, including +10 for sealed armor. Track purchase DC +6 manually (Future p. 75, FUTURE-39) | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-40 | manual | Modify Listen DC only for the suppressed item | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-41 | reference only | The PL 8 psionic grenade requires independent saves if used outside the standard ceiling (Future p. 77, FUTURE-41) | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-42 | reference only | PL 8 Boost Armor exceeds the ceiling. Its +10 feet follows the printed speed (Future p. 78, FUTURE-42) | [future-player-gear-pl7-8.json](../rules/converted/future-player-gear-pl7-8.json) | [review-gear.test.js](../apps/web/src/review-gear.test.js) |
| FUTURE-43 | reference only | Classify Space combat suit and Boost Armor as powered |  |  |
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
| FUTURE-88 | manual | Record human age modifiers separately at the middle-age threshold |  |  |
| FUTURE-89 | reference only | Weren are outside ordinary 2277 character creation |  |  |
| FUTURE-90 | partial | Price Elasticity in the Re-Evolution budget | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| FUTURE-91 | partial | Removing Neutrad Dependency costs exactly 6 MP | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| FUTURE-92 | partial | Remove one Ability Decay for 4 MP and retain the other on reload | [evolutionary.js](../packages/rules/evolutionary.js) | [evolutionary.test.js](../apps/web/src/evolutionary.test.js) |
| FUTURE-93 | partial | Count Ruins Explorer Evasion toward talent prerequisites | [talent-preview.js](../packages/rules/talent-preview.js) | [talent-preview.test.js](../apps/web/src/talent-preview.test.js) |
| FUTURE-94 | partial | Apply Resolve to the defensive level check | [resist-intimidation.js](../packages/rules/resist-intimidation.js) | [resist-intimidation.test.jsx](../apps/web/src/views/resist-intimidation.test.jsx) |
| FUTURE-95 | partial | Check both prerequisites for Soldier powered armor proficiency | [advanced-bonus-feats.js](../packages/compendium/advanced-bonus-feats.js) | [feat-preview.test.js](../apps/web/src/feat-preview.test.js) |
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
