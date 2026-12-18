# Progression and level advancement

Open Progression from the character header or section navigation. Expand a held class for its current row, or Training for existing ranks and caps. Select a class to compare its next row with the current combined class values. Try an ability increase at the appropriate levels. Resetting, switching characters or leaving the tab clears the draft. Saved XP stays on the sheet.

## Applying a level

1. **Record XP** saves the GM's award or a corrected total. Enter a total first on sheets with unknown XP. The form shows any cap before saving. One award can grant at most one level. See *d20 Modern Core Rulebook*, PDF pp. 19 and 40.
2. At the threshold, choose the class and any required ability increase. Changing classes clears class-dependent choices. Canceling the class picker preserves them.
3. Open **Level choices**. Choose any talent or class feat, enter or roll the Hit Die, and allocate all skill points. Select a general feat when earned. The sheet rechecks prerequisites as ranks and other awards change. For older sheets with unknown species, select the applicable skill point rate if prompted.
4. If Wealth is recorded, enter the Profession check total including modifiers. The sheet adds any increase from ranks, including those just bought. See *d20 Modern Core Rulebook*, PDF pp. 40–42 and 71.
5. **Review level** summarizes the proposed changes. Cancel returns to the draft. **Apply level** updates the active character and level history in browser storage. A warning identifies session-only saves if storage is unavailable.

Check situational effects and Tribal or Beastlord technology restrictions with the GM. Unresolved rulings and unsupported feat prerequisite checks remain blocked. Encounter XP calculation is outside this flow.

## Advanced and prestige classes

Use **Include advanced classes** and **Choose class** to compare the 46 campaign options. Search by class, feature or prerequisite. **Show available only** filters the picker to classes whose requirements the saved sheet meets. Expand a row for checks, projected gains and sources. **Preview class** keeps the comparison on this tab. Cancel keeps the previous preview.

The [entry checks](../../packages/rules/class-entry.js) use the character's existing base attack, training, feats, talents, traits and origin. An unmet prerequisite blocks the level draft. A player can confirm a missing fact such as a qualifying primary allegiance individually. A confirmation cannot override a known failure. Class levels already held do not repeat initial entry checks. Evolutionary still requires mutation options enabled. Master Tech uses the campaign skill Craft (electronic) for the printed Craft (electrical).

The [advanced features](../../packages/rules/advanced-features.js) and [Fallout features](../../packages/rules/fallout-features.js) use the selected class row and published rules. Open a feature for its benefit and page reference. Required selections appear in the draft. Applying the level records separate features, upgrades, bonus grants and choices. A feat also shown as its granting class feature only applies once. Advanced classes load automatically on a saved sheet that holds one.

For example, Soldier entry requires a base attack bonus of +3, 3 ranks in Knowledge (tactics) and Personal Firearms Proficiency. Buying those ranks during the proposed level cannot qualify the character. A qualified Soldier selects Weapon Focus at entry. A later specialization uses an existing focus. See *D20 Modern Core Rulebook*, PDF pp. 165–167. Focus choices use the Core proficiency picker. Custom equipment profiles are outside its coverage.

Enclave Enhanced Deathclaw 1 adds the rolled Intelligence gain before training, grants native literacy and unlocks separate language purchases. Record the language for each full new rank. See *Fallout d20 Rules*, PDF p. 45 and FALLOUT-34. Evolutionary grants 4 MP at levels 2, 5, 8 and 10. Bank them or buy up to one mutation per new character level. Re-Evolution has a separate exchange allowance. See *d20 Apocalypse*, PDF pp. 95–96 and APOCALYPSE-03.

Passive bonuses apply to supported sheet checks and totals. Activated abilities, target-dependent effects, campaign access, custom equipment and individual power uses still need table context. Review the feature text on the saved sheet. A legacy sheet missing earlier choices can require additional information before an upgrade.

The class lists and feature descriptions follow [campaign access](../fallout-ruleset.md#advanced-and-prestige-classes), *D20 Modern Core Rulebook* PDF pp. 165–188, *Fallout d20 Rules* PDF pp. 23–45, *d20 Past* PDF pp. 35–36, *D20 Future* PDF pp. 17–36 and *d20 Apocalypse* PDF pp. 60–63, 84–85 and 95–96.

## Calculation sequence

1. [Catalog](../../packages/compendium/advancement.js) reads Core Table 1-2, PDF p. 19, species adjustments and the six basic class progressions. Include advanced classes loads the approved rules collection. Campaign class names and IDs distinguish Expedition Explorer from Ruins Explorer.
2. [Progression state](../../packages/rules/advancement.js) looks up the next XP threshold by effective level and the next feat, ability increase and caps by actual level. A missing XP value stays unknown. A missing species and effective level together default to no adjustment for the XP comparison. Stop at the last published XP threshold. See [campaign advancement](../fallout-ruleset.md#experience-level-advancement-and-multiclassing) and Fallout PDF pp. 6, 8–9.
3. Replace the selected class's cumulative row, or add level 1 of a new class. Sum base attack, Fortitude, Reflex, Will, Defense and Reputation. Compute additional attacks from combined base attack. Current sheet totals can also contain personal and equipment modifiers. Core PDF pp. 40–42, CORE-01 through CORE-03.
4. Use the class award and new total level for action points. Show HP as a range with a minimum gain of 1 and include retroactive Constitution changes. Use the Deathclaw Hit Die override. Skill points use permanent Intelligence without a first-level multiplier. Include recorded Robust, Swift Learner and Smarty Pants where applicable. Use both Human and nonhuman rates if the species is missing and rates differ. Core PDF pp. 26 and 40–42, Fallout PDF pp. 8–9 and 20–22, Future PDF pp. 17–36.

## Reviewing talent options

At basic class levels 1, 3, 5, 7 and 9, expand the class talent list under the projected gains. Search by talent or tree name and use **Show available only** to narrow the list. Each entry shows its tree, prerequisites, benefit and source. General feats earned at the same character level have independent filters.

The [talent preview](../../packages/rules/talent-preview.js) checks the saved character against the selected class’s Core and Fallout trees. For example, a Strong Hero who already has Extreme Effort qualifies for Improved Extreme Effort. Advanced Extreme Effort still requires the improved talent. Infiltrator 4 and Ruins Explorer 8 each count as having Evasion for Fast Hero prerequisites. See *D20 Modern Core Rulebook*, PDF pp. 21–32 and 172, and *D20 Future*, PDF pp. 24–26, ruling FUTURE-93.

Linguist requires one purchased Speak Language rank or three purchased Read/Write Language ranks. Free abilities and language names without recorded ranks do not qualify. Hellfire and Brimstone requires GM confirmation of qualifying membership. See *Fallout d20 Rules*, PDF pp. 21–22. Reviewing these options leaves the saved sheet and the starting talent picker unchanged.

## Allocating starting skill points

In **Starting choices**, open **Allocate skills** or **Edit ranks**. Search by skill, specialty or ability. Use **Show** to narrow the list to class, cross-class, assigned or affected skills. The search shortcuts `class` and `cross` also work. Expand skills to inspect training, armor penalties, sources and check modifiers before equipment.

Each + or − spends or refunds one point on a valid allocation. One point buys one rank in either a class or a cross-class skill under the [campaign rule](../fallout-ruleset.md#skills-languages-and-training). The selector sets purchased ranks directly. Granted ranks cost nothing and stay intact even if they exceed the normal cap. For example, a Strong Hero with Wastelander Survival can retain 3 granted ranks and buy no more. Occupation competence affects the check separately. See *d20 Modern Core Rulebook*, PDF pp. 33–35 and 43–47, and *Fallout d20 Rules*, PDF pp. 11–13.

**Needs attention** shows corrections and pending feat rank requirements. Resolve unavailable purchases by removing them or reverting the earlier choice. **Apply ranks** keeps partial allocations in the draft. Continue and saving require valid purchases and exact spending. Cancel or Escape in the dialog discards only its staged edits. **Cancel creation** on any wizard step immediately discards the entire draft and returns to Overview with the original character active.

## Choosing a species

In **Identity & origin**, select **Change species**. Expand any of the four choices to compare adjustments, grants, restrictions and starting packages. Everyone starts with one class level. The species adjustment changes effective level. Human is the default and requires a background. Super Mutant Intelligence is entered on **Ability scores**. See *Fallout d20 Rules*, PDF pp. 6–14 and campaign rulings FALLOUT-09 through FALLOUT-13.

The radio buttons preview changes. **Apply species** changes only the species. The draft retains the Human background, Super Mutant Intelligence result and later selections. Switching back restores eligible choices unless you have replaced them. Check the preview for affected grants, skills, traits, feats and gear. Review flags choices that need correction before saving. Character totals wait for complete scores, a class and any required background or Intelligence result.

## Choosing a Human background

In **Identity & origin**, use **Choose background** to compare all six options. Expand several at once to compare first-level and permanent restrictions. Wastelander covers scavengers and settlers and grants 3 Survival ranks. Reaver grants 3 ranks in an Intelligence skill you select in **Starting choices**. Tribal grants Survival in place of Beastlord’s Handle Animal. See *Fallout d20 Rules*, PDF pp. 11–13 and FALLOUT-12.

Use **Change background** to preview affected choices. For example, switching from Wastelander to Vault Dweller can leave Military eligible while making Demolitions unavailable. Check the replacement occupation skill and purchased ranks before saving. Applying changes only the background. Previous choices may be restored by switching back until you replace or remove them. The wizard keeps one applied starting package.

## Choosing a starting class

Open **Choose class** or **Change class** in the wizard. Search by name, key ability, skill, talent or tree. Expand multiple classes to compare saves, Hit Die, class Reputation, skills and talent options. All six basic classes are selectable. Each row uses the same draft before starting talent effects. See *D20 Modern Core Rulebook*, PDF pp. 13 and 21–32, and *Fallout d20 Rules*, PDF pp. 21–22.

Select a different class to compare current totals (including your talent) with the proposed totals before a new talent. Check the preview for affected skills, occupation benefits and feat requirements. **Apply class** clears the previous talent, specialization and membership confirmation only when the class changes. Later choices and purchased ranks stay in the draft for revalidation. Choose the new starting talent in **Starting choices** and check the resulting totals in Review.

## Starting talent pilot

In **Create character → First class**, select a class. In **Starting choices**, use the radio controls to choose one starting talent. Expanding a row only shows its details. Class changes clear the previous talent, specialization and membership confirmation. The selection survives filtering and can be changed from Review before saving.

The wizard passes a selected ID and selection callback to the same component used by Progression. Later tiers remain visible but disabled. Additional requirements can be completed during creation. Confirm Hellfire and Brimstone membership before leaving Starting choices. For Linguist, purchase one Speak Language rank or three Read/Write Language ranks in Starting choices. Smarty Pants requires a skill and makes it a class skill even at zero ranks. Always-cross-class restrictions still apply.

Run `npm test -- starting-talents.test.js character-creation.test.jsx progression.test.jsx` to verify the selection and preview workflows together.

## Skill specializations

On **Starting choices**, select a skill for Savant, Skill Emphasis or Smarty Pants when prompted. **Starting choices** has equivalent pickers for Reaver and Tech Wizard. Search by skill or ability and compare the projected benefit, rank limits and affected purchases. **Apply skill** keeps the choice in the draft. Cancel or Escape restores the earlier choice.

## Starting occupation selection

Open **Choose occupation** on the Occupation step. Search the 24 campaign occupations by name, eligible skill or eligible feat. Expand several entries to compare requirements, class skill overlap, bonus feats and sources. Enter age and ground transport experience in Identity & origin. Deathclaws skip occupation selection.

When changing occupations, check the preview before applying. Skills and feats that no longer qualify become inactive. Inactive choices can be removed or restored by switching back. If too many skills remain eligible, deselect the excess. Purchased ranks stay in the draft and are checked against the new caps. Review shows the active bonuses, occupation feat and skill selections. See *D20 Modern Core Rulebook*, PDF pp. 33–35, *D20 Future*, PDF pp. 9–10 and *Fallout d20 Rules*, PDF pp. 6–14.

Use the inline occupation skill list to search by name or ability. Select permanent class skills up to the occupation limit. Class overlap grants +1 competence. Selecting or removing a skill can change its rank cap. Existing ranks keep the same price. Selected names stay visible during a search.

Run `npm test -- occupation-options.test.js character-creation.test.jsx` to verify the catalog, comparison and saved character.

## Starting trait selection

In **Starting choices**, select **Choose traits** to compare all 20 player traits. Choose zero, one or two. Species restrictions appear on unavailable rows. The selected names stay visible when filtering. At the limit, remove a selection before adding another. Apply traits updates the wizard draft. Cancel and Escape discard the staged changes.

Complete Tech Wizard’s skill choice or Good Natured’s optional feat exchange below the applied traits. Changing species can make a trait inactive. Remove or replace it before continuing. Secondary choices can be restored during editing, but only active choices appear in Review and on the saved sheet. Ham Fisted grants Brawl. Fear the Reaper opens an extra feat slot and requires a future complication agreed with the GM. See *Fallout d20 Rules*, PDF pp. 15–16.

Run `npm test -- starting-traits.test.js character-creation.test.jsx` for the trait combinations and wizard flow.

## Starting feat selection

On Occupation, compare the listed bonus feats above the skill list. On Starting choices, use Choose or Change in a feat slot above Skills and languages. Each slot opens the same searchable list of 155 starting feats and perks. Expanding a name reveals its requirements, benefit and source. Use **Choose specialization** in the same dialog for feats requiring one or more choices. **Back to feats** retains the staged choices. Good Natured uses its own limited list, including the option to keep the original grant. Cancel or Escape discards the staged edit and returns focus to the slot.

The wizard evaluates each candidate without counting the slot being edited. A feat can be pending when another selection or skill purchase could satisfy its prerequisites. Check the reason shown on the slot, then choose the prerequisite or adjust ranks. Continue and final creation require the complete combination to qualify. Granted feats, the occupation bonus and the Good Natured exchange are separate from these slots. Fear the Reaper adds a third slot while active.

Run `npm test -- starting-feat-picker.test.js starting-feats.test.js character-creation.test.jsx` to check the picker, prerequisites and wizard.

## Reviewing feat options

Expand the class bonus feat or general feat under the projected gains. Each award has its own search and available-only filter. Expand a feat to see its prerequisites, benefit when recorded and source. Switching classes clears both filters. Changing the ability increase preserves them and updates eligibility.

[CharacterOptions](../../apps/web/src/components/character-options.jsx) displays a title, description and options with stable IDs, names, statuses, reasons and optional details. The [feat preview](../../packages/rules/feat-preview.js) supplies those values. It checks projected class totals, existing feats, permanent origin restrictions, recorded ranks and the optional ability increase. An available option assumes the selected class can be taken. Pending skill purchases, specializations, missing data and unverified imports can require review. When both awards occur together, an independently available prerequisite in the other list can prompt review. Neither list grants a feat.

For example, Strong Hero 2 offers 13 class options. At STR 14 without Power Attack, Cleave is blocked. At character level 3 with another class level, the general feat could provide Power Attack first. See D20 Modern - Core Rulebook.pdf pp. 19, 21–22, 77–78 and 82.

Class-only imports carry their own prerequisites, benefit and source in the class catalog. The preview distinguishes an unresolved campaign ruling (`adjudication`), incomplete automation (`implementation`), missing character information (`character`) and a pending selection (`choice`). Keep unrecorded mutation history distinct from an explicitly empty list. Oathbound requires a declared allegiance. Repeating it requires a broken prior oath and a new allegiance. See *d20 Apocalypse* PDF pp. 59–60 and *D20 Future* PDF pp. 12–16.

## Verification

Run `npm test -- advancement.test.js feat-preview.test.js talent-preview.test.js progression.test.jsx`. For Rowan, advancing Strong from level 2 to 3 produces total level 4. The threshold is 6,000 XP. Before the optional ability increase the preview shows 2–9 HP, 5 skill points, 7 action points gained and 11 available. Base attack rises from +2 to +3. Rank caps become 7 and 3.5. The saved character remains level 3.

Run `npm test -- level-up level-training level-awards progression.test.jsx read-only-api` for the saved workflow. With Rowan, set 6,000 XP, advance Strong, increase Strength, choose Improved Extreme Effort, enter 5 on the Hit Die, buy 5 Jump ranks and enter a Profession total of 8. Review and apply. Reload to verify level 4, 24 current HP, 11 action points and Wealth +5.
