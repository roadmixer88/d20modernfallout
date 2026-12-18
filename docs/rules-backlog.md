# Rules regression backlog

This review covers the 22 decisions initially marked unverified in the [decision map](../scripts/rules-adjudications.js). The [campaign rulings](rules-adjudication-questions.md) control where the books differ. Page numbers refer to PDF pages. Code paths below start in `packages/rules/` unless qualified. Test names are under `apps/web/src/`.

The items below track regression cases and steps players handle at the table. A passing suite only covers the behavior it asserts. The class baseline records catalog values at `490a0a5` and requires independent comparison with the cited tables before any update.

## Goals and remaining work

The goal is a dependable character sheet and compendium for the 2277 campaign. A player should be able to find the applicable rule, see how the sheet calculated a result, and know which inputs or consequences still belong to the table. A maintainer should be able to trace that behavior to a source, a campaign ruling where relevant and a test that would catch a regression.

For each group of rules, check the source and campaign applicability, inspect existing behavior, fix demonstrated gaps and test the player workflow. Record the passage decision and its limits. Preserve manual and GM decisions where appropriate. Keep saves local, the API read-only and startup within budget.

### Where the review stands through milestone 128

Of 12,500 passages, 1,515 have individual decisions (12.1%). These include 1,060 partial passages with scenario links, 24 GM decisions and 431 reference entries. The [remaining inventory](../reports/inherited-passages.csv) has 10,985 passages whose labels come from broader coverage. Those labels currently indicate 3,458 partial, 3,787 manual, 2,449 GM and 1,291 reference only. Individual review can change them. A single test may support many rows, while one paragraph may need several tests. See the [live matrix](rules-coverage.md) for updated counts.

### Proposed milestones after 128

Milestone 129 is the current handoff. The split below is a planning estimate. Reassess the numbering after the first investigation and ruins pass. The estimates describe review and testing, with implementation where the evidence shows a gap.

| Milestones | Work | What to verify |
| --- | --- | --- |
| 129–131 | Research, Investigate and Gather Information | Compare access and facility modifiers, distinguish staff and hero checks, check time, retries, costs and secret results. |
| 132–135 | Investigation and infiltration | Follow a lead through opposed detection, disguise, documents and alarms. Record what the GM decides and what players can see. |
| 136–139 | Ruin condition and safe movement | Respect established sites. Check condition modifiers, table boundaries, movement triggers, Survival and mishaps on unkeyed sites. |
| 140–144 | Scavenging and recovered stock | Check area, time, previous searches and finds. Verify quantity and inventory changes happen once across character switches and reloads. |
| 145–148 | Health and recovery | Check stabilization, recovery, treatment, medicine use and persistent conditions across turns and saves. |
| 149–152 | Advancement and character updates | Check multiclass totals, attacks, skill ranks, talent grants and action points before and after saving. Reconcile earlier open checks with newer tests. |

### Remaining work by area

Counts include the proposed milestones above. The order prioritizes common player workflows. For optional material, establish campaign applicability before scheduling automation.

| Area | Passages awaiting individual review | Next actions |
| --- | ---: | --- |
| Skills, health and advancement | 951 | Finish the proposed pass, then cover training, languages, social checks, crafting, conditions, chems and recovery. |
| Characters, classes, feats and mutations | 3,142 | Compare prerequisites and level tables with the source books. Test grants, stacking, activation, expiry, exchanges and legacy saves. |
| Equipment, weapons, armor and trade | 2,135 | Check individual profiles, access, prices, fit, ammunition, consumables, stock and resource accounting. |
| Vehicles and machines | 1,872 | Check crew actions, chases, damage, repairs, robots, implants and power use. |
| Campaign | 118 | Verify 2277 availability, faction permissions, companions, technology limits and rule precedence across all areas. |
| Space and magic | 2,767 | Separate material relevant to the campaign from optional systems, GM procedures and reference tables. Test applicable exceptions. |
| Combat | 0 | Keep testing interactions with new features, especially special attacks, reactions, resource spending and turn changes. |

**Sizing the work.** The last three passes reviewed 156, 90 and 119 passages. At that pace, an exhaustive review would take roughly 70–122 more comparable passes, averaging about 90. The estimate describes review volume only. Table-heavy areas can move faster than rules involving several characters or saved state. Re-estimate after milestone 152 using observed throughput and the mix of work remaining.

### Verification and publication follow-up

- Reconcile the priority tables at the end of this file with the current tests. Keep confirmed behavior, outstanding checks and permanent player responsibilities distinct.
- Exercise special attacks, action points, inventory, effect expiry, character switching and reload. Keep needle rifle area and paired nanoround damage with the GM pending clarification.
- Verify old saves, interrupted saves, recovery, keyboard navigation and touch use. Record human feedback separately from simulated playtesting.
- Refresh the [publication review](rules-publication-review.md), which covers milestone 33. Check campaign access, regressions, read-only API behavior and startup performance. Before release, rehearse backup recovery and rollback and check the deployed origin with a test profile.

## Review of the 566 passages from 0e5875b

The [matrix](rules-coverage.md#individual-passage-reviews) counts current passages. See the [filtered CSV](../reports/reviewed-passages.csv) for exact text, classification, reasons and related tests. Each entry is keyed by the guide, heading and ordinal. The verification script checks the passage text against the saved digest.

| Former Classes passage | Where to find the rule now |
|---|---|
| adjudication-candidates/1 | [Open Arms](/compendium/guide-classes.html#table-1-2-the-ambassador), paragraph 13, FUTURE-08 |
| adjudication-candidates/2 | [Engineer prerequisites](/compendium/guide-classes.html#engineer), paragraph 2, FUTURE-09 |
| adjudication-candidates/3 | [Reconfigure Weapon](/compendium/guide-classes.html#table-1-6-the-engineer), paragraph 16, FUTURE-10 |
| adjudication-candidates/4 | [Explorer Lore](/compendium/guide-classes.html#table-1-9-the-explorer), paragraph 12, FUTURE-11 |
| tri-staff-weapon-statistics/1 through /3 | [Tri-staff](/compendium/guide-classes.html#tri-staff-weapon-statistics), one restored table row |

### Occupation language choices

Resolved under CORE-64 (Core pp. 33–34). Academic and Dilettante offer a new spoken language. Academic also offers literacy. Check that each uses one occupation choice and no skill points. When combining a free capability and paid training in the same language, only the paid rank counts toward Linguist (CORE-05).

### Manual review checkpoint from 61eefd9

The initial inventory contained 77 individual manual passages. The first implementation pass at `751f2a8` moved 11 to partial. The second pass moved the 11 remaining Feats passages to partial. The third covered the three individual Combat passages. The original 58 partial passages retain their evidence. The [generated matrix](rules-coverage.md#individual-passage-reviews) and the reviewed CSV give current counts and exact passage IDs.

| Completed passages | Executable scenarios | Remaining player or GM steps |
| --- | --- | --- |
| Classes · hunter-trap-lookup/1–7 · Fallout p. 41, FALLOUT-33 | hunter-profiles, hunter-tracking, hunter-group | In Skills, choose Set Trap (level 5) or Set Ambush (level 8). Confirm elapsed setup rounds, triggers and target counts. Resolve Spot, disarm, escape and damage application at the table. The sheet saves independent records, including each damage result. |
| Classes · explorer-trailblazing/1 · Past p. 35, PAST-01 | explorer-grants, trailblazing | In Skills, confirm travel conditions and normal duration. Roll Survival or take 10. The calculator consumes applicable one-check bonuses. Its estimate is temporary. Record actual time, companions and supplies separately. |
| Feats · feats-from-craft-cybernetics-to-mastercrafter/8–10 · Future p. 13, FUTURE-97 | mastercraft-grades, mastercrafter | Workshop already applied the three DC increases. It now shows both DC adjustments before starting. Confirm the object, skill, base values and any existing improvement. Apply the result to the item once. |

### Feat workflows reviewed after 751f2a8

| Completed passages | Executable scenarios | Remaining player or GM steps |
| --- | --- | --- |
| Feats · feats-from-nerve-pinch-to-starship-battle-run/4–7 and /14–18 · Future pp. 14, 33, Core p. 73 | salvage-table, salvage-tech, salvage-wealth, salvage-roll | In Skills, identify the destroyed machine, confirm available time and prior attempts, then resolve Search. Use one unique wreck name across the roster. Confirm other devices, removed characters and the separate sample with the GM. The Wealth gain includes the value of recovered parts. Apply no second sale or trade credit. Mecha and starships stay reference only. |
| Feats · sense-mutation/1 · Apocalypse pp. 59–60, Core p. 74 | sense-mutation | Confirm the subject, distance, species and full round. Enter the opponent's Disguise total or use the GM's private ruling. The GM reveals any mutations. Advance the sheet's day or week only after the appropriate elapsed time. |
| Feats · quick-reload-with-historical-weapons/1 · Past p. 19 | historical-reload | Gear and Combat show the action cost for recognized names. Confirm custom weapons and spend the action and ammunition at the table. Update loaded rounds in Gear. |

Salvage and Sense Mutation save pending results. Spend action points before resolving, replacing the latest roll or reloading the page. The result survives a reload but interactive roll history is session-only. A stale roster conflict leaves a session-only change. Reload and check the recorded wreck before continuing.

### Combat workflows

In **Combat → Special attacks**, adjust the attack with action points before making another roll. Finish the maneuver before clearing combat choices, switching characters, ending the turn or reloading. The sheet saves spent points, one-use effects and disabled actions. The current attack, landing and aid reminder are temporary.

| Completed passages | Executable scenarios | Remaining player or GM steps |
| --- | --- | --- |
| Combat · knockout-blow/1 · Core pp. 88, 108, 132, 142, 148, Fallout p. 19, CORE-26, FALLOUT-41 | knockout-blow, knockout-conversion | Confirm reach, helplessness, vulnerability and the full round. Resolve provocation. Use the automatic critical damage button before another damage roll. Compare the nonlethal result to the target’s Constitution and resolve Fortitude and duration separately. |
| Combat · helping-allies-and-attacking-an-area/1 · Core pp. 29, 149, Future p. 14 | melee-aid, aid-oath | Confirm melee position and identify the ally and opponent. After success choose attack or Defense. Apply the displayed circumstance bonus on the ally’s next turn against that opponent only. Improved Aid Another and qualifying Oathbound are included. Avoid granting the benefit a second time through an activation. |
| Combat · helping-allies-and-attacking-an-area/3 · Core pp. 149–150, Fallout pp. 9, 13–14 | throw-range, throw-action | Supply the printed increment, distance and any required weapon size. Combat checks Far Shot and locates the landing corner. Spend one explosive in Gear, using the dedicated action for a prototype. Confirm burst coverage, saves and target effects separately. |

### Armor workflows reviewed after bff24b3

All ten individual Armor passages moved to partial at `2c8fe53`.

| Completed Armor passages | Executable scenarios | Remaining player or GM steps |
| --- | --- | --- |
| armor-and-protective-equipment/1 · Fallout pp. 75–77, FALLOUT-16 and FALLOUT-57 | scratch-armor | Plan the pieces in Gear. Confirm salvage, checks, upkeep and weight. The record is a manual suit. Apply its effects separately and confirm missing nonproficient Defense and maximum Dexterity with the GM. |
| armor/1 · Past p. 28 | historical-armor | Settle acquisition separately. Confirm the speed limit for a base other than 30 ft. |
| improvised-shield/1 · Apocalypse p. 27, APOCALYPSE-14 | shield-defense, shield-hand | Record acquisition under Armor and hold the shield in Inventory. The GM confirms proficiency. Confirm unknown weapon grips in Full attack. |
| silent-suit/1, space-combat-suit/1–2 · Future p. 75, FUTURE-43 | silent-suit, space-suit | Confirm the named prototype and costs. Resolve seal, communications and zero-gravity jetpack use at the table. |
| chameleonic-surface/1–3, gravlight-systems/1 · Future pp. 60, 75 and Future Tech p. 22, FUTURE-39 | armor-gadgets | Confirm the PL 7 host, seal, gadget approval and costs. Keep one suit per row. Local approvals and gadgets stay with the character when exporting an equipment template. |

### Apocalypse weapons reviewed after 2c8fe53

Ten individual Weapons passages moved to partial at `c0b7d80`.

| Completed Weapons passages | Executable scenarios | Remaining player or GM steps |
| --- | --- | --- |
| brain-buster/1 · Apocalypse pp. 25–26 | brain-buster | Choose the primary end when recording the weapon and select it in both hands for Full attack. |
| dirty-gun/1, disc-shooter/1, rock-launcher/1, heavy-rock-launcher/1, tire-shredder/1 · Apocalypse pp. 25–26, Core pp. 87, 136, 142–143 | apocalypse-table, cartridge-costs, apocalypse-fire, reload-disabled | Use the dedicated Gear presets. Confirm action time, provocation, available rocks and ordinary debris. The Dirty gun and Disc shooter use single-shot under APOCALYPSE-15. The Tire shredder always requires a full round under APOCALYPSE-16. While disabled the sheet blocks combined loads that require two actions. |
| table-2-12--ammunition/1–3 · Apocalypse p. 26 | apocalypse-table, cartridge-costs, apocalypse-fire | Confirm local trade separately. Lots become loose reserve units. Record weights where known. Stocks with matching names are spent in carried inventory order. Existing weapons retain their previous load handling. |
| irradiated-debris/1 · Apocalypse pp. 14–15, 25–26, Future pp. 81–82 | debris-exposure, apocalypse-fire | Track rounds within 5 ft outside lead shielding. Enter the 24-hour total and qualifying total cover for a preview. Adjudicate hit exposure separately and record saves, incubation and effects at the table. |

### Future ammunition reviewed after c0b7d80

Three manual passages and three related GM table rows moved to partial. The 560 individual reviews then included 109 partial, 29 manual, 27 GM and 395 reference only.

| Completed Weapons passages | Executable scenarios | Remaining player or GM steps |
| --- | --- | --- |
| table-3-13-progress-level-7-ammunition-types/1–2 and /4 · Future p. 73 | future-lots, future-loads | Confirm a named prototype, access, acquisition, compatible bullet caliber, weight and actions in Gear. Load a single lot into a known empty magazine. Return remaining rounds to the same carried reserve before switching types. Row /3, rail gun shards, stays GM-dependent. |
| deflecting/1 · Future pp. 73–74, Core pp. 87–88, FUTURE-99 | deflecting-shot, skip-minimum | Confirm a smooth solid surface within 10 ft of the target and enter Defense without eligible cover. Select Skip Shot in Roll options. The sheet requires at least two damage dice and removes one. |
| plasma-coated/1 · Future pp. 73–74, FUTURE-98 | plasma-shot | Enter the armor bonus included in target Defense for a direct attack. Leave it blank for manual resolution. Apply resistance to each component in roll history. Use the ballistic share for the odd point. |
| seeker/1 · Future pp. 73–74 | seeker-shot, future-suppression | Check the attack breakdown for the ranged bonus. Shots, including misses and suppression, use loaded ammunition. The GM resolves suppression saves. |

### PL 7 concussion weapons and gravity snare reviewed after 0205bd4

Three Weapons passages moved to partial. The 560 individual reviews now include 112 partial, 26 manual, 27 GM and 395 reference only. The gravity-prototypes scenario covers GM approval, named issue, equip and reload for all three. Resolve acquisition separately. Rifle and snare use standard attacks only despite the printed S (FUTURE-102). No ammunition is listed. Weapon records persist locally. Target follow-ups belong to the current session.

| Completed Weapons passages | Executable scenarios | Remaining player or GM steps |
| --- | --- | --- |
| concussion-rifle/1 · Future pp. 73–74, 82–83, Core p. 215, FUTURE-54, FUTURE-101 | gravity-prototypes, concussion-impact | Enter damage dealt after reductions and actual distance to a solid surface. Confirm gravity, Tumble and saves. Apply movement, prone and collision damage to the target. |
| concussion-rod/1 · Future pp. 73–74, FUTURE-100 | gravity-prototypes, rod-split | Resolve resistance after splitting the final roll, including critical hits. Bludgeoning gets the odd point. |
| gravity-snare/1 · Future pp. 73–74 | gravity-prototypes, snare-save | Confirm uncertain hits and report the target’s Reflex result. Corrections keep the duration roll. Track rounds and adjudicate escape on the target. |

### Milestone 8 · PL 7 grenades

Five Weapons passages moved to partial. Record a named, GM-approved prototype in Gear. Resolve the attack and landing once in **Combat → Special attacks → Thrown explosive** (Core pp. 149–150, throw-range and throw-action). Enter the 10 ft increment and applicable size. Spend the grenade in Gear even on a miss. Gear records a confirmed throw without repeating its action or disabled HP cost. The GM identifies affected targets. Apply saves, resistance and conditions on each target.

| Weapons passages · Future pp. 73–74 | Scenario | Table and storage boundaries |
| --- | --- | --- |
| dissolver-grenade/1–2 · FUTURE-38 | cloud-rounds | Advance once per round for ten rounds. Use one 2d6 acid result for that round. Living creatures starting their turns inside save separately each turn. The GM resolves organic material damage. |
| gravitic-grenade/1 | gravitic-burst | Share one 6d6 bludgeoning result within 10 feet. Use the displayed half for successful Reflex saves. |
| stun-grenade/1–2 · FUTURE-36 | stun-targets | No damage within 15 feet. Exclude immune targets. Only after both saves fail roll 1d4 rounds. Record each duration before resolving another target. See Core p. 141. |

Reload preserves zero stock and the current cloud round, burst or last stun result. Removing the row removes its record. Independent review caught a replenishment bug in restoration. The mounted tests and repeat storage checks cover the fix.

### Milestone 9 · Weapon sound suppressor

Both sound-suppressor-weapon passages moved to partial (Future p. 74, FUTURE-40, weapon-suppressor). Gear calculates purchase and firing Listen DCs for a GM-approved named PL 7 ranged weapon. The player supplies base DCs, settles trade and records the gadget separately. Other sounds are unchanged.

### Milestone 10 · Campaign and Characters

Six manual and five GM rows moved to partial. The 560 individual reviews now include 130 partial, 13 manual, 22 GM and 395 reference only.

| Passages | Scenarios | Boundaries |
| --- | --- | --- |
| Campaign · reputation/1–2 and reputation-check-modifiers/1–4 · Core pp. 38–39 | recognition | In Campaign the GM determines possibility, applicable observer modifier, circumstances, die and reaction. Check observer-specific bonuses separately. Apply the result only to eligible checks for that observer this encounter. |
| Characters · age-physical-details-and-carrying-capacity/1–2 and /6 · Core pp. 36, 122, FUTURE-88 | age-preview, manual-aging | Creation shows cumulative Human adjustments. Record adjustments once outside base scores and confirm carrying Strength. Check other species separately. Existing characters and starting levels stay unchanged. |
| Same heading /3 · Core pp. 36–37 | human-build | Optional Table 1–11 calculator uses the table’s 60-inch male base despite the example. Copy chosen details to Appearance. Species controls reach and size. |
| Same heading /5 · Core p. 122 | carrier-load | In Gear transfer stacks to Stored elsewhere. Select one carrier’s stacks, supply capacity and other cargo, and check incomplete weights. Carry status persists. Record the temporary manifest separately. |

### GM review and remaining queue

Reviewed the remaining 22 GM rows for player assistance. Keep permission decisions with the GM.

- Six Campaign rows cover setup, faction access, era, settlements and ruin zones. One Characters row covers party effective level. Use Campaign notes and creation requirements. No numerical rule follows solely from these choices.
- Four Classes rows cover historical permissions, ship borrowing and an optional spring. Confirm applicability before using Favor DC 30 or spring rewards. Keep the optional campaign effects outside routine 2277 automation.
- One Armor row and four Weapons introductions cover prototype, era and settlement access. Existing named acquisition and supply guidance assist these checks. The six other Weapons rows cover bio-agent supply, packs, shards and plasma pistol access. Review packs, shards and the pistol alongside the next rifle workflow. Keep bio-agent availability separate.

Resume with **Weapons**. Filter the reviewed CSV by manual. The 13 remaining passages start with plasma-rifle/1, rail-gun/1 and rail-gun-shards/1 (Future pp. 73–74). Include the PL 7 pistol under FUTURE-37. Check separate 50-charge packs and 20-shard lots, empty reloads, single and automatic fire, and saved reserves. Keep ordinary Fallout ammunition separate. The other ten rows cover grav glob, light antitank pistol, nanorounds, needle weapons, power cestus, render rifle and zero-point battery.

### Milestone 11 · Reference-only review and Urban Tracking

Checked the original 395 reference-only decisions against 2277 access and the recorded source groups. This was an applicability pass, not a new transcription audit. Retained 383. The exception was **feats#urban-tracking/1–12**. Tracer level 1 automatically grants this feat (Future pp. 16, 34), despite its absence from selectable lists. Review automatic grants alongside starting, general and bonus choices in future audits.

| Original group | Retained | Reason |
| --- | ---: | --- |
| Classes | 275 | 111 excluded Future and 147 excluded Past class passages. Seven Genetech entries, three editorial notes, a campaign action-point row, a Dogfighter warning, four historical profiles and an Apocalypse availability overview add no selectable 2277 mechanic here. Check specific Apocalypse adjustments separately. |
| Feats | 46 | 31 unavailable feat passages, nine historical introduction dates and six mecha or spacecraft salvage entries. Checked 155 starting options, 157 general choices, 772 bonus options across 52 classes and class grants. |
| Weapons | 24 | PL 8–9, above the campaign ceiling. Preserve off-campaign corrections including FUTURE-41. |
| Armor | 10 | Seven PL 8–9 passages, two introduction or navigation entries and one descriptive field-of-view sentence. |
| Campaign | 25 | Six setup or play examples, ten introduction and navigation entries, nine alternate-setting passages. |
| Characters | 3 | Reference links, academic examples and alternate-setting introduction. |

The **urban-tracking** scenario checks the automatic award, all six population bands, −1 DC per full three creatures, +1 per completed day, +5 for lying low, the fast −5 check and vehicle speed (Core pp. 156–162). In Skills the player rolls Gather Information. The GM rolls the required count privately and determines trail difficulty and progress. Players observe retry time. Ordinary inquiries remain distinct. No campaign rulings changed.

### Milestone 12 · First inherited passage review

The original 560 now comprise 142 partial, 13 manual, 22 GM and 383 reference only. The [additional review mappings](../scripts/review-inherited.js) add 14 partial and one reference-only passage. These are the seven aging and three height and weight entries from Core Tables 1–9 and 1–11, the Tracer level 1 Urban Tracking description and the three grenade rows and descriptive footnote from Future Table 3–14. Use the same scenarios and limits as above. No other Tracer abilities or progression values are validated by this grant test.

### Milestone 12 continued · Injury and recovery evidence

Reviewed nine more inherited Health passages (Core pp. 26, 132, 142–143, Future pp. 81–82, Fallout pp. 52–53, Drugs pp. 1–2). Disabled and dying now link to action, stabilization and death tests. The six injury overview rows link to specific tested portions. The seventh is navigation. This adds eight partial and one reference-only review. The six new named scenarios exercise existing tests. No healing or condition behavior changed.

- Check HP, temporary pools, action costs and automatic death separately. Confirm whether a move is strenuous. Pending actions interrupted by HP changes still need a dedicated test.
- Natural healing eligibility and capped doses have evidence. Complete rest still needs a calculator. Use actual level under CORE-22. Check Cancerous Growth, Faster Healing, Rad Child and Glowing One before automating exposure-dependent bonuses. Validate treatment limits separately.
- Exposure modifiers and damage tracking do not establish incubation or disease progression. Likewise, specific chem timers, suppression and drain conversion do not establish general calendar, disease or poison automation.

The combined 584 reviews leave **11,916** passages in [the inherited queue](../reports/inherited-passages.csv). The queue excludes reviews, adjudications and scenario records. Continue ordinary gameplay checks in health (376), combat (327) and advancement (152). Start with field-treatment-and-healing/1–6, then action timing, magazine expenditure and level-up persistence. These counts identify scope only. Keep digest and scenario checks for each promotion to individual review.

### Milestone 13 · Plasma and rail weapons

In Gear → Weapons, record one approved named firearm and its reserve separately. Equip and load in Gear. Resolve attacks in Combat. The **pl7-firearms** scenario covers the plasma pistol and rifle, rail gun, shards and related ammunition rows, including Future Table 3–11 (PDF pp. 69, 73–74). Keep the printed Personal Firearms Proficiency for these particular *Future* profiles under [campaign equipment rules](fallout-ruleset.md#equipment-availability). Fallout plasma profiles and their energy proficiency stay separate. The PL 7 pistol is DC 17, Licensed (+1) under FUTURE-37.

- Each standard PL 6 power pack holds 50 charges. Each approved rail gun lot holds 20 shards. No substitute cells or special ballistic ammunition. Confirm access, trade and ammunition weight separately. The load summary flags missing weights.
- Return a partial reserve to its original row before switching. A loaded weapon and its source cannot be removed until unloaded. Restoration clears inconsistent loads with missing, duplicate, mismatched or nonempty reserves. A change of lot clears prepared-magazine confirmation. Reviewers reproduced both edge cases and verified the fixes.
- The sheet preserves existing untagged equipment. A matching name alone never assigns a prototype. Gear uses the normal box magazine rules for prepared packs and magazines. Confirm removal time with the GM.

### Milestones 14–15 · Future Tech weapon calculations

These Gear panels calculate effects for named, approved prototypes. They do not create inventory, apply damage to another creature or spend ammunition. Record the result before leaving Gear. The source is *D20 Future Tech*, PDF pp. 19–22.

| Scenario | Confirm at the table |
| --- | --- |
| grav-glob | Enter rounds since impact and critical save. Track the 1–16 lb glob, movement penalties and Strength DC 17 removal separately. |
| antitank | Confirm extension, proficiency, distance, hit and direct object. Apply hardness reduction only to that object. Discard after firing even on a miss. |
| power-cestus | Confirm a qualifying unarmed hit and record each gauntlet separately. Add 2d4 lethal damage once. |
| render-hit | Resolve the normal slashing hit separately. Reflex DC 15 negates the additional Constitution damage. |
| zero-point | For an eligible pack weapon calculate six times capacity and +4 purchase DC. Record the modified weapon separately. The standard pack workflow remains fixed at 50. |
| nano-delay | Set one material, add +4 to ammunition purchase DC under FUTURE-23 and roll the duration after a confirmed hit. No impact damage. The GM resolves paired damage entries and tracks each following round. |
| needle-fire | Check magazine capacity, available rounds, poison jam and a qualifying Burst Fire estimate. The pistol specifies a 5 ft square. Confirm rifle area with the GM. Apply attack modifiers and update actual ammunition separately. |

No new permanent rulings were inferred for the rifle area or paired damage. Revisit these only if automating the target outcomes. The 13 previously manual Weapons rows and five related GM rows now have partial evidence. The original 560 comprise **160 partial, 17 GM and 383 reference only**. No manual rows remain in that cohort. Manual steps remain within partial workflows.

### Milestones 16–17 · Rest and treatment

Overview previews ordinary rest and field treatment (Core PDF pp. 75–76, 142–143, CORE-22/60/63). **rest-preview** checks actual level, maximum HP and recovery eligibility. **field-treatment** separates stabilization and revival and previews confirmed treatment results. Confirm checks, kit, actions, daily limits and elapsed time. Record the selected result in Current HP once. Track temporary ability damage, special bonuses and calendar changes manually. Long-term care replaces ordinary recovery for the same interval.

### Milestone 18 · Fire modes and advancement

Reviewed combat#burst-fire-autofire-and-suppression/1–8 and advancement#check-xp-and-level-benefits/1–24. **fire-modes** checks tracked and unknown magazines, confirmation, three- and five-round bursts, area fire, suppression range, saves and the OICW setting (Core pp. 80–82, 149–150, Fallout pp. 46–47, Future p. 64, FUTURE-35). Targets and exemptions still require GM confirmation. **xp-cap**, **xp-benefits** and **xp-apply** check all 20 benefit rows, the one-level award cap, advancement and reload. Core pp. 19, 40–42 and Fallout pp. 6, 9 distinguish effective XP level from actual level for rank caps, feats and ability increases.

Across milestones 13–18, 57 inherited passages received individual decisions, including weapon tables, nanoround settings and field treatment. Combined coverage is **641 reviewed** (236 partial, 17 GM, 388 reference only), with **11,859 inherited**. All partial rows require executable evidence. The startup bundle uses only the eight Fallout equipment tables needed by starting and inventory profiles. The server and catalog retain the complete source.

### Milestone 19 · Action points

**action-awards** checks 52 class projections at actual levels five and six on a multiclass Super Mutant. **xp-apply** checks that four saved points plus a seven-point award leave eleven, with seven in the advancement history. Level application rejects unsafe HP and AP totals before they can be lost on reload. **action-dice**, **action-spending** and **action-boost** check eligibility, Second Wind, shared limits, the Daredevil exception and the separate feat. Declare timing before the GM reveals the result (Core 20–32, 36–42, 165–167, 174, Fallout 23, Apocalypse 61–63, Past 35–36, Future 12, 24–26, 30–31, CORE-04).

### Milestone 20 · Pending attacks

**pending-recovery** checks disabled attacks after healing, unconsciousness, restoration and round changes (Core 142–143). Charge the completed attack once. The books do not specify interruption by death. The sheet clears the unfinished attack on death without an extra HP loss and retains the spent action through a same-round correction.

### Milestones 21–22 · Exposure and sickness

Campaign & notes → Radiation exposure uses the 2277 table, rounding total rounds up before qualifying cover and personal reductions. **radiation-rules** covers 40 cells, all disputed entries, the moderate source, five sickness profiles and Glowing One damage immunity. **radiation-workflow** checks a 12-round high source behind hardness 19, Fortitude DC 18, minimum incubation and damage rolls, and a new pinned deadline beside an older note. The player totals visits within 24 hours, confirms avoidance, saves and overlaps, updates total radiation Constitution damage in Combat and tracks buildup. Start daily saves one day after initial damage. Two consecutive successes end ordinary disease. A failure resets the streak even at zero damage. See Core 216, 395–396, Fallout 30, 46–47, 73–75, Future 81–82 and Apocalypse 14–15 (FUTURE-56, APOCALYPSE-01, FALLOUT-17/29).

### Milestone 23 · Hazard deadlines

**hazard-timers** checks manual reminders and targeted caregiver modifiers through a round and reload. Confirm immunity, profile, treatment, elapsed time and daily outcomes. Poison usually requires a second save after a minute even on initial success. Disease damage follows incubation after failed exposure (Core 75–76, 215–216, Future 16). The sheet does not advance an exposure calendar.

### Milestone 24 · Fallout zones and attacks

**fallout-presets** and **fallout-sheet** distinguish 16 residual area entries from three one-round flash sources, with no crater flash option (Apocalypse 14–15). Choose the era and zone. The GM supplies local contamination, proximity and creature triggers. Verify ordinary versus golden gecko, other bites, Glowing One proximity and all ten Irradiate results (Fallout 15–16, 80–82, 86, 90, FALLOUT-07). Resolve Radiation Beam direct damage separately from its DC 18 low exposure (Future Tech 76, FUTURE-69).

These six milestones add 54 individual reviews. The combined **695 reviewed** include 289 partial, 17 GM and 389 reference only. **11,805 inherited** remain.

### Milestone 25 · Treatment and RadAway

**hazard-care** applies confirmed Treat Injury ranks to one eligible follow-up roll. Enter zero if already represented by a condition. **radaway-use** and **radaway-withdrawal** check the 10% boundary, one injector spent, retained mutations and unrelated conditions, radiation damage removal and delayed withdrawal. Track exposure and sickness separately. Confirm access to advanced equipment, including PL 6 Neutrad from a faction, vault or rare salvage. Confirm the 1d4-hour cure at the table (Core 75–76, Future 70–71, 82, Fallout 52–53, Drugs 2, DRUGS-01).

### Milestones 26–27 · Ordinary hazards and profiles

In Campaign & notes, **hazard-outcomes** covers declared poison immunity, the secondary save after success, seven Core disease profiles, filth fever and both rad scorpion variants. A failed daily save resets progress. Two successive daily successes end ordinary disease. Inhaled exposure combines disease modifiers and matching helmet protection once. Subsequent daily checks omit the exposure bonus. On marked damage, resolve the separate drain check and account for Ultra Immune System. Record ability changes and deadlines manually. Specific profiles such as Apocalypse superviruses take precedence (Core 215–216, Fallout 73–75, 85, 88, Future 16, 210, FALLOUT-17).

### Milestone 28 · Paired attacks

**pair-continuity** covers the six paired attack rows, double weapons, separate iterative penalties, hand requirements and One Hander. Switching heroes clears the hand selection. AP spending survives a reload and resets on the next round. Confirm the action, targets and completion (Core 37, 86, 99–100, 139, Fallout 15, 63, CORE-21, FALLOUT-54).

### Milestone 29 · Chem intervals

**chem-intervals** checks Buffout at 20 and 21, weekly versus daily reuse, withdrawal duration and independent removal through reload. **chem-crash** checks each Voodoo Plus dose and **chem-factors** checks Flower Child combined with other traits before rounding. Confirm time, presence and treatment outcomes (Fallout 15, 18, 52–53, Drugs 1–2, FALLOUT-01/45/49, DRUGS-01/02/03).

### Milestone 30 · Firearm resources

**combat-resources** checks automatic and semiautomatic suppression, two heroes with matching item IDs, turn locks and ammunition after missed autofire and burst attacks. Targets, saves and untracked loads stay manual (Core 78–82, 96–101, 135–138, 149, Fallout 46–47, CORE-65).

### Milestone 31 · Publication readiness and character integrity

The [publication review](rules-publication-review.md) records the scope and remaining gaps. **storage-integrity** covers malformed rosters, sample resource totals, legacy strings and cleared temporary scores. A readable ally can open without replacing unreadable data. Baseline updates now list removed test names before writing.

### Milestones 32–33 · Trade estimates

Skills → Barter uses one selected method. **barter-preview** checks all five margin bands in both directions, the 400 example, fractional quotes and hero switches. Core 45 resolves tied checks by ability score, then reroll. Fallout 22 gives no zero-margin adjustment. Confirm that adjustment, special percentage benefits and settlement with the GM. **trade-alternatives** checks merchant attitudes, approved parity, optional opposed Diplomacy and the 17 vs 13 Wealth example. Enter totals before Diplomacy. Confirm trader stock and record transfers manually. TU alone do not replace Wealth (Fallout 22, 48, Apocalypse 22–24, Future 57, APOCALYPSE-11, FUTURE-21).

Milestones 25–33 add 52 individual reviews. Across all cohorts, **747 reviewed** include 338 partial, 17 GM and 392 reference only. **11,753 inherited** remain.

### Milestone 34 · Starting equipment and permissions

**starting-access** exercises all nine approved packages in creation, checks free issue, loaded rounds and separate spare reloads, and restores the Reaver energy weapon in Gear. PL 6 requires a confirmed source. **starting-wealth** covers Profession and Windfall independently. Confirm actual stock, training, eligibility and GM grants manually (Fallout 9–14, Core 71, 90, 92, Future 6–8, FALLOUT-11).

### Milestones 35–36 · Purchases and sales

Gear → Purchases and requisitions separates local currency totals from abstract Wealth. **wealth-exchange** checks the zero-Wealth threshold, automatic purchases, every loss band, a failed purchase and assisted retry, both sale routes and restoration. Confirm shopping time, helper cost, legality and physical transfers separately. **workshop-wealth** checks component purchases with the same bands. Conditions affecting Wealth apply before comparing the DC. General d20 effects apply to the check. Only the permanent delta updates the saved balance. Protect malformed balances and breakdowns before restoring original-level Rowan. **profession-gain** checks advancement separately (Core 71, 92–95).

### Milestones 37–39 · Licenses, requisitions and special purchases

**trade-license** covers all four restrictions, separate fees and the alternative market premium and expedited wait. **faction-issue** requires authorization and stock. The approved example is 12 + level 5 + 5 = 22 against DC 19. Resolve adjustments before entering the final total. Confirm delivery, issue or loan and returns manually (Core 94–95, CORE-15). **market-preview** keeps mastercraft price, optional PL comparison and the robot ceiling separate. The robot estimate is a GM reference. PL comparisons do not authorize stock above the campaign ceiling (Core 91–95, Future 6, Future Tech 85).

### Milestones 40–41 · Adventure awards and on-hand objects

**adventure-reward** checks all 20 Table 7-3 levels, halves a combined level with rounding down and a minimum lookup of 1, and applies one approved share with an optional remainder point (Core 205, CORE-29). The GM determines combined level and distributes any remainder. **on-hand** checks DC 10 or below with the −10 penalty during play. Confirm plausibility with the GM. No Wealth is spent (Core 93–94).

### Milestones 42–43 · Faction and Wealth references

**faction-reference** compares all 16 communities to the approved 2277 table. Changing communities clears the pending request, including stock and authorization (Future 6–8). **wealth-reference** checks seven financial brackets and 20 actual-level benchmarks. These are comparisons only. The printed sequence begins +7, +5 (Core 39, 205).

This pass adds 120 individual reviews. Across both cohorts **867 reviewed** include 455 partial, 17 GM and 395 reference only. **11,633 inherited** remain. Headless Edge exercised the eight Gear methods at widths 360 and 1,280 without horizontal overflow. A DC 11 purchase from Wealth 3 persisted at 2 after reload. These were simulated checks. Human touch testing and production migration remain open.

### Milestones 44–46 · Initiative, attacks and position

**initiative-order** and **opening-defense** check mixed awareness, late entries, tied results, Bruisers last and flat-footed exceptions (Core PDF pp. 24, 133–135, Fallout p. 15, FALLOUT-03). Each hero saves the rolled modifier with the count. Compare missing legacy modifiers manually. Temporary participants reset on leaving Combat or switching heroes. Clear them between encounters. The GM sets awareness, turn changes, durations and when flat-footed ends.

**attack-resolution** and **attack-position** check natural rolls, Jinxed, critical threats, confirmation, ammunition, touch Defense, higher ground, posture, longarm adjacency and range (Core pp. 79–80, 96–101, 129–141, 145–148, Fallout pp. 15–18, 46–47, 91, FALLOUT-04/05/14/15). Review caught thrown improvised weapons and explosives bypassing prone restrictions. The correction blocks new throws and preserves pending landings. Confirm unusual weapon profiles, line of attack and movement manually.

### Milestones 47–49 · Cover, defenders and prices

**cover-check** combines independent degrees, location confirmation, an intervening creature and one eligible melee Blind-Fight retry (Core pp. 81, 145–147, Fallout pp. 46–47, 91). Supply the base Defense and final attack result. The GM confirms degrees, location and any waiver. Apply saves and damage separately. **defender-posture** distinguishes pinned and helpless Defense and shows standing costs including Flexible (Core pp. 136, 138, 145–147, Fallout p. 18, CORE-20). Resolve random grapple targets manually.

**unlisted-price** checks all 49 purchase costs and one cent over each ceiling (Core p. 205). A GM estimates the dollar value and handles above-table costs. No Wealth or inventory change occurs.

### Milestones 50–52 · Damage, turn actions and nonlethal hits

- **490a-D1**, **critical-dice**, **paired-table**, **cleave-drop**, **FALLOUT-08**, **area-quarter** and **iron-fist** cover mitigation, critical dice, paired attacks, follow-ups and feature timing (Core pp. 82, 86, 131–132, 139, 169, 177, Fallout pp. 15–19, 52). Confirm each drop or kill and eligible effect.
- **action-cost** checks all 49 Table 5-2 entries and the campaign standing exception. **opportunity-budget** checks shared uses. Confirm threatened squares, movement, exceptions and available actions at the table (Core pp. 24, 78, 82, 135–140, CORE-20).
- **nonlethal-hit** checks one mitigated hit against current Constitution, Fortitude DC 15, action point adjustment and duration without deducting HP (Core p. 142). The save retains the original threshold across other rolls and Constitution changes. Finish before navigating away and track the resulting condition manually.

This pass adds 170 reviews. Across both cohorts **1,037 reviewed** include 620 partial, 17 GM and 400 reference only. **11,463 inherited** remain. Simulated Edge checks at 360, 768 and 1,280 pixels exercised initiative, standing, cover, nonlethal damage and Gear valuation without horizontal overflow. Reload preserved the rolled count and modifier. Human touch testing remains open.

During verification, OneDrive reported regular synced files as links in directory listings. The static host now checks individual file metadata without following symbolic links. The single-node suite simulates those listings and excludes directories with page names. The API remains read-only.

### Milestones 53–54 · Ready, delay and defensive turns

**turn-timing** exercises declared actions and triggers, expiry, lower counts, interruption order and browser save failures (Core PDF pp. 134–136, 148, Fallout p. 15, FALLOUT-03). A ready survives one round boundary. Confirm the trigger or expire it at the next action. Triggering in the following round replaces the regular turn. The sheet records this without enforcing a complete turn economy. Resolve simultaneous interruptions, delay disputes, and temporary opponents that are no longer present at the table. Round spending stays separate (**action-spending**, **opportunity-budget**, CORE-04).

**defensive-turn** checks the −4 attack penalty, melee-only Combat Expertise, loss of dodge, Master Defender, the five-rank Tumble threshold and Total Defense (Core pp. 76, 82, 136–138, Future p. 21, Fallout p. 91, CORE-58). The fighting defensively choice is temporary. Confirm eligibility and clear it after the round if the round control is unavailable.

### Milestones 55–56 · Movement and reinforcements

**movement-plan** uses armor, carried weight, visibility, Constitution and structured conditions to preview movement, withdrawal and running (Core pp. 81, 87, 122, 134–144, Fallout pp. 15, 46–47, 91, CORE-14, FALLOUT-56). Review caught fatigue permitting running and charging. Both previews now exclude them. Freeform conditions remain manual. The GM confirms the combined Run and heavy load limit, terrain, reinforcement entry, pursuit, morale, surrender and scene transitions.

### Milestones 57–61 · Maneuvers and escape

- **maneuver-check** covers bull rush, overrun, trip, size eligibility and follow distance (Core pp. 85–86, 152–153, Apocalypse pp. 41, 43–44, APOCALYPSE-08).
- **disarm-check** covers grip, creature and weapon size, worn items and nine object Defense sizes (Core pp. 85, 151, 153). Super Mutants and Deathclaws now start at Large.
- **grapple-check** separates grabbing and holding, checks all nine size modifiers, multiple opponents, pin escape and a rope DC from the binder’s check (Core pp. 61, 153–155, CORE-06).

Supply the requested totals. Confirm reach, touch attacks, provocation, available space, exceptional creatures, counterattacks and ongoing conditions. Record item transfers and limited uses separately.

### Milestones 62–64 · Objects, damage and campaign exceptions

**object-hit** checks all 11 substances and 23 object profiles, energy adjustment before hardness, and the break DC reduction at half HP (Core p. 151). FALLOUT-22 uses the approved Salvage Cutter exception and normal T45LE hardness (Fallout pp. 62, 67, 70–71 and campaign equipment). Footnote 4 stays unassigned. The preview accepts a hit after saves. The GM resolves repair, access, cover and function. Track actual HP and equipment expenditure separately.

### Milestones 65–66 · Grid and flanking

**grid-range** checks alternating diagonal costs, an obstructed route and charge limits. **flank-check** checks confirmed melee flanking separately from ranged attacks and incoming Defense (Core pp. 138, 144–145). Confirm threat, reach, exceptions and path with the GM. Apply charge modifiers manually.

This pass adds 113 reviews. Across both cohorts **1,150 reviewed** include 718 partial, 23 GM and 409 reference only. **11,350 inherited** remain. Simulated Edge checks at 360, 768 and 1,280 pixels found no horizontal overflow with the new panels open. A readied trigger and initiative survived reload. A 70-point hit left a steel door at 60/120 HP with break DC 33. Human playtesting remains open.

### Milestones 67–69 · Scatter and grenade effects

**blast-grid**, **throw-range** and **throw-action** check the four burst diagrams, landing corners and the grid boundary after a throw (Core PDF pp. 106, 149–150). **burst-effects** covers PL 6 concussion immunity and the approved 10-foot radius, EMP direct damage versus shutdown and stun, Fireflush and cumulative Tangler hits (Future pp. 67, 69, FUTURE-33/34). Changing the EMP attachment count clears the previous damage and saves. Use confirmed hits for Tangler. Confirm landing, saves and equipment exceptions, spend stock once and apply the effects separately. **cloud-rounds** and **stun-targets** retain their separate PL 7 timing and save sequences (Future pp. 73–74).

### Milestones 70–72 · Exposure and falls

**exposure-check** tracks consecutive choking pairs, breath rounds, independent vacuum pressure checks and abnormal air. **fall-check** covers gravity, Tumble, falling objects, pinning and the 20d6 total cap (Core pp. 83, 214–215, Future pp. 82–85, CORE-32, FUTURE-52/53/54). These are temporary previews. Confirm consequences, escape checks and effects separately. Save elapsed time, affected targets and remaining deadlines in the scene note before leaving Campaign.

### Milestones 73–76 · Perception and orders

**senses-check** separates presence from location, applies verified sight and scent ranges, and checks the equipment noise and camouflage rules (Core pp. 146–147, 214, 227–229, Future pp. 75–77, 186, FUTURE-39/40/84). The GM confirms senses, actual lighting, wind, equipment access and obstacles. **orders-review** checks Rule Through Fear at both grants, eligible recipients, overlapping morale, AP and expiry after reload (Fallout pp. 37–38, FALLOUT-31). Confirm hearing, relay, language and crew requirements per feature. **melee-aid** and **aid-oath** cover melee assistance separately (Core p. 149).

### Milestones 77–81 · Scene transitions, encounter levels and XP

- **scene-note** protects unsaved notes and restores the saved Session Log template. The player records procedure, time, affected targets, open objectives and rewards. The GM decides transitions and consequences.
- **encounter-level** checks hazard intervals and adjustments, skill DCs, independent obstacle counts, threat and opposition advantage (Core pp. 206–208). The GM selects obstacles faced together and can override the derived EL.
- **party-xp** checks every cell and dash in both parts of Table 7-8. Use participating effective levels, average with halves up and halve the EL 1 total for EL 0 where available. Round individual shares down (Core pp. 208–210, CORE-30). The calculator awards nothing automatically. Record XP in Progression and apply any Wealth payment separately in Gear (Core p. 205, CORE-29).

### Milestones 82–86 · Survival, lighting, traps and temperature

**survival-clock** covers ignition, recurring saves, extinguishing and separate food and water clocks. **senses-check** includes all four Table 7-9 sources and the approved directional flashlight (Core pp. 83, 119–121, 214, CORE-31). **trap-precision** preserves training and Intelligence by default, with a Dexterity alternative for GM-approved precision checks (Core pp. 59–60, CORE-26). Sheet rolls appear in history. Use the displayed modifier separately for secret checks. Hunter traps retain their own state and activation rules (Fallout p. 41). **weather-clock** checks intervals, prior checks, clothing and exposure damage (Core pp. 75, 83, 214, CORE-59). Confirm overlapping equipment bonuses manually.

This pass adds 156 individual reviews. Across both cohorts **1,306 reviewed** include 866 partial, 23 GM and 417 reference only. **11,194 inherited** remain. Simulated Edge checks at 360, 768 and 1,280 pixels found no horizontal overflow in the expanded Combat and Campaign panels. EMP direct damage and attachment effects remained distinct, five level-5 heroes at EL 6 received a preview of 420 XP each, and a saved scene survived reload. Human playtesting remains open.

### Milestones 87–90 · Devices and facilities

**device-check** covers both difficulty tables, access, tool penalties, steel and zip-tie cuffs, vehicle locks and pinned technology. CORE-26 keeps Intelligence as the default. The GM authorizes manual precision, makes the secret check and resolves consequences. Jack of All Trades permits an untrained attempt. Cautious needs one rank in the relevant skill (Core PDF pp. 57–60, 82, 117–119 and Future pp. 11, 13).

**facility-check** distinguishes all 14 personnel modifiers and times from the bonus for using equipment yourself. Confirm availability with the GM. Supply a personnel d20 or a hero check total and record actual time separately (Core PDF p. 214).

### Milestones 91–93 · Reloading and energy weapons

**ammo-check** covers Quick Reload and feed timing, Far Shot at the expanded rifle’s 150-foot increment and separate SEC and MFC reserves. The Wattz 2000 Expanded Capacity now equips as a 24-charge MFC longarm. Catalog refresh recognizes matching single legacy items, preserves unknown or partial loads and leaves stacks and custom stock alone. Confirm prepared loaders and equipment access (CORE-14, CORE-17, FALLOUT-19, Core PDF pp. 82–84, 87, 96–101, 136 and Fallout pp. 55, 59, 65).

### Milestones 94–100 · Attack and Defense

**size-check** previews all nine modifiers on supplied pre-size totals. **invisible-check** and **shot-check** cover the +2 attack bonus, Dexterity exceptions and the 10-foot exception for firing into melee. Confirm visibility, cover and engagement separately. **combat-math** checks minimum damage, Strength, critical hits, unarmed strikes and natural Reflex results. **coup-check** uses confirmed eligibility and supplied damage to preview a survivor’s Fortitude save. The GM resolves the target’s actual state (Core PDF pp. 24, 129–134, 137, 142–148).

### Milestones 101–104 · Turn actions, vehicle scale and escape

**action-timing** covers splitting a full-round action, exchanging remaining attacks for a move, provocation and special timing. **vehicle-scale** compares 5-foot and 50-foot squares and the same-square chase exception. Transfer range to the attack manually. **escape-check** uses CORE-06 to resolve the printed rope conflict in favor of the binder’s Dexterity check +10. Use Combat for opposed escape and confirm active opposition, fit and elapsed time (Core PDF pp. 61, 117–119, 138–140, 153–156).

The pass adds 87 partial and three reference decisions. Across both cohorts **1,396 reviewed** include 953 partial, 23 GM and 420 reference only. **11,104 inherited** remain, with none in the Combat guide. Simulated Edge checks at 360, 768 and 1,280 pixels showed no horizontal overflow in expanded Combat and Skills panels. They checked size, a DC 23 survival save, facility totals and reset, a 20-foot chase range, rope DC 22 from a binder check of 12 and lock DC 50. Human playtesting remains open.

### Milestones 105–108 · Balance, Climb and terrain

**vertical-check** applies surface DCs, cumulative bracing and footing adjustments, armor, pace, damage rechecks and catch DCs. Use the GM’s route and load limits. A disabled climber can recheck after damage but cannot spend a full round climbing. Confirm gravity, clearance and actual position on the map. Use Campaign to resolve falls. Superlube uses DC 15 and crawling grants +5. Climb remains unavailable in zero gravity (Core PDF pp. 50–52, 142–144, Future pp. 16, 82–83, Future Tech pp. 15–18, FUTURE-07/55).

### Milestones 109–112 · Jump

**jump-check** uses the specific long jump table. A 30-foot jump needs DC 35 with a straight 20-foot start or DC 70 without one. Run applies to long jumps either way and competes with other competence bonuses. Enter the check before speed and Run, confirm size and apply any gravity changes once. The preview uses full 10-foot speed intervals. The GM confirms synergy, movement remaining, edge catches, reach outside the table and landing consequences (Core PDF pp. 49, 66–67, 87, Future pp. 82–83, CORE-08/14).

### Milestones 113–117 · Swim and Tumble

**water-check** applies −1 per complete 5 lb of known gear to Swim rolls, including worn items and excluding stored items. Resolve missing weights separately. The normal-gravity preview checks pace, submersion, breath cost and hourly fatigue. Supply the number of strenuous actions during breath holding and subsequent successful Constitution checks. **tumble-check** distinguishes a reaction during a fall from movement past opponents. Acrobatic needs one Tumble rank even if Jack of All Trades allows the attempt. Apply the fall reduction only once (Core PDF pp. 75–76, 78, 81, 136–138, 214, Future p. 13).

### Milestones 118–120 · Contact hazards

**contact-check** previews acid splash and immersion by round, electrical saves with insulation and acid rain warning time for heroes with at least five Survival ranks. The GM confirms exposure, cover and saves. Track elapsed time, fumes and HP separately (Core PDF p. 216 and Apocalypse pp. 39–55).

### Milestones 121–124 · Detection and field Survival

**detection-check** separates fixed Listen DCs from typical opposed results, applies barriers and listener penalties and checks Search distance. Preserve GM control over rolls and DCs of 25 or higher. **field-survival** shows people fed, additional people protected and natural hazard results. Carry the higher applicable Survival bonus to Weather exposure and record supplies manually (Core PDF pp. 68–69, 73, 75, 214, CORE-59).

### Milestones 125–128 · Navigation and trail work

**navigate-check** covers trip length, recovery, branch and position checks, Tribal home territory and starship course requirements. The home benefit prevents getting lost. Ordinary delays can still apply. **trail-check** keeps covering tracks and clearing foliage mutually exclusive. The GM confirms the check for each mile or round, equipment and movement. Expedition Explorer journey time remains separate (Core PDF p. 69, Fallout pp. 13–14, Future pp. 9–16, Apocalypse pp. 56–63 and Past p. 35).

This pass adds 107 partial, one GM and 11 reference decisions. Across both cohorts **1,515 reviewed** include 1,060 partial, 24 GM and 431 reference only. **10,985 inherited** remain. Temporary previews leave HP, supplies and campaign time to the table. Simulated Edge checks at 360, 768 and 1,280 pixels found no horizontal overflow with the new panels expanded. They confirmed DC 70 and 35 for the same 30-foot jump, high reach and drop results, hourly fatigue, navigation recovery and 7 damage from a rolled 15 on a successful electrical save, falling to zero with insulation. Human playtesting remains open.

**Next pass · milestone 129.** Review skills#research, skills#research-access-modifiers, skills#investigate-intelligence and skills#gather-information-charisma. Test access prerequisites, elapsed time, facility personnel and the GM’s secret results. Continue through investigation and ruin exploration.

### Regression coverage for partial passages

The [evidence table](rules-coverage.md#evidence-for-partially-automated-passages) connects each passage to named scenarios. A fresh verification run requires every linked scenario to pass. Use the **Scenario evidence** column to check the result. **Partial** describes how much the sheet handles, including where the player supplies facts about another character, equipment or campaign time.

### Remaining table procedures

- **Combat.** See the special attacks table above. Combat also tracks known loads and suppression expenditure. Resolve the target’s Will save and movement at the table. Track unknown loads manually (CORE-65, Core pp. 80–82, 149–150 and Fallout pp. 46–47).
- **Equipment.** Advanced prototypes require approval. Use Gear to resolve the Gauss rifle or plasma grenade once. Supply the ranged touch result or landing and the target saves, then apply the displayed damage or shutdown to the targets (Future Tech pp. 19–21). Confirm access, suit fit and helmet pairing.
- **Workshop.** In Skills, confirm access, elapsed time and matching parts on hand. Deduct spent parts and apply completed improvements to the chosen item. Verify that Mastercrafter retries retain paid XP and Craft Cybernetics retries retain components (Future p. 13, FUTURE-97).
- **Cybernetics.** Record each patient’s counted attachments, fatigue and injury. Apply excess negative levels and electrical vulnerability on the patient. Use one injury per operation (Future pp. 13, 193–194, FUTURE-96).
- **Expedition Explorer.** Confirm recruitment circumstances and elapsed replacement time in Progression. Manage the follower’s own sheet separately (Past pp. 19–20, 35–36).
- **Character and campaign.** Core pp. 36, 38–39. Players track aging manually. The GM evaluates recognition, local circumstances and faction access. Apply recognition modifiers only against the relevant observer.
- **Feats.** Determine radiation intensity before using a hazard save. Apply Rad Soaker once. Confirm situational prerequisites such as allegiance, salvage targets and scavenging. When a mutation has no dedicated attack, track its boost use and resolve the attack at the table.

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
| FUTURE-02 · Future p. 13 | Tested Craft Cybernetics and Mastercrafter against the specialty and science thresholds in review-feats.test.js. |
| FUTURE-08 · Future p. 18 | Tested Open Arms at Ambassador levels 3 and 5 for +1 and +2 Diplomacy. A higher competence bonus wins. |
| FUTURE-09 · Future pp. 21–22 | Tested Engineer Craft (electronic) at 5 versus 6 ranks in review-classes.test.js. |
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
| PAST-02 · Past p. 35 | The same projections check Expedition Explorer 10 Defense +7 and Reputation +5. The Explorer workflow suite checks Sidekick recruitment, persistence and replacement. |
