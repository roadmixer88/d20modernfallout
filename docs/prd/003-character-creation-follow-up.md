# PRD 003 · Character creation wizard follow-up

**Status** Wizard improvements implemented. Rules automation decisions remain open.

**Parent** [PRD 001 · Main character sheet UI](001-main-character-sheet-ui.md)

## Goal

Players can tell what remains to complete, understand why a choice is unavailable, and fix an invalid build without re-entering valid choices.

The designer reviewed the wizard layout and interaction code. QA reviewed validation against the current flow and exercised rules cases locally. Desktop browser layout, narrow viewports, and assistive technology still need verification.

## Designer recommendations

- **High priority** Put budget and selection errors beside the affected controls. On failed Continue, focus a summary with links to those controls. Associate field guidance and errors programmatically and preserve entered values. Keep relevant errors visible until the player resolves them.
- **High priority** Organize Starting choices into readable Traits, Skills and languages, Feats, and Other details sections. Show live counts for spent and total points and filled and required feat slots. Identify granted feats and ranks, purchased ranks, and occupation competence bonuses.
- **High priority** Add edit links from Review to owning steps and show individual feat choices and purchased and granted ranks. Preserve valid choices when players go back. When an upstream change invalidates a decision, show the affected decision and how to fix it.
- **Medium priority** Verify the nested skill list works with a keyboard, at 320 CSS pixels, and at 400% zoom. Consider a layout that scrolls with the page if the nested list makes controls difficult to reach. Confirm the intended behavior for canceling or recovering an edited draft.

## QA recommendations

- **High priority** Put trait selection before skill allocation and skill allocation before feats. Offer a searchable feat picker with the full requirements, the requirements currently unmet, and the rules reference. Keep an already selected feat visible if an earlier edit makes it invalid.
- **High priority** Add scenario coverage for exact and off-by-one budgets, whole ranks at fractional caps, automatic grants, same-level feat chains in both pick orders, and revalidation after upstream changes. Exercise both successful and blocked Continue with keyboard and screen reader navigation.
- **Medium priority** Expand guided options for persistent feat parameters and trait choices, including Good Natured and Tech Wizard. Review language training costs and approved equipment packages, including loaded ammunition. Specify which unstructured choices may be adjudicated by a GM and how approval is recorded before implementing overrides. [Campaign character options](../fallout-ruleset.md#character-options)

## Acceptance criteria

| ID | Scenario | Expected result |
| --- | --- | --- |
| CC-01 | Continue with a point-buy or skill budget one point short or over. | Continue blocks, the error states the exact difference, and the focused summary points to the relevant controls. Exact allocations proceed. Rolled scores bypass the point-buy budget. |
| CC-02 | Select a feat with an unmet ability, class, species, rank, or supporting feat requirement. | The feat states which requirement failed. A pair of qualifying same-level feats works in either order. A feat dependent on an unqualified selection stays invalid. |
| CC-03 | Filter ranks after spending points, then change the occupation or class. | Filters preserve rank choices and spending. The change preserves eligible choices and identifies any ranks, talents, feats, or occupation benefits that now need attention. |
| CC-04 | Inspect Review, edit a prior step, and return. | Review shows chosen and granted benefits and skill allocations. Edit retains the draft. Return to review stops at the first invalid step and remains available during correction. Back or a numbered step resumes normal navigation. |
| CC-05 | Complete the wizard by keyboard, at 320 CSS pixels, and at 400% zoom, then check it with a screen reader. | Labels, budgets, errors, and rank controls remain reachable. Successful navigation announces the new step, and failed validation announces the problem and provides a path to the affected field. |
| CC-06 | Select a numbered step with a partial or completed draft. | Earlier steps always open. Forward navigation checks every step before the destination in order and focuses the first blocking step’s error summary. An incomplete destination can open. Navigation preserves the draft and only Create character saves it. |

[Core character creation and feat acquisition, PDF pp. 13–15 and 77–90](../converted/core-introduction-reviewed.md) · [Core feat prerequisites](../converted/core-feats-part-1.md) · [Fallout player traits, PDF pp. 15–16](../converted/fallout-player-traits.md)

## Rules review and approval

- Record native languages and literacy separately from purchased training. Core gives native speech and literacy without ranks and charges one rank per additional language for each capability. Fallout origins can restrict access, change costs, or suppress native literacy. Use **Assign languages** in Starting choices or during advancement. Default native speech and literacy to English and allow changes. Starting Deathclaws speak Deathclaw only until Enclave Enhanced Deathclaw 1 unlocks training under FALLOUT-34. Offer examples and accept GM-approved names. Linguist requires one purchased Speak Language rank or three purchased Read/Write Language ranks. [Core skills, PDF pp. 71 and 74](../converted/core-skills-part-3.md) · [Fallout playable species, PDF pp. 9–14](../converted/fallout-character-creation.md)
- The Starting Gear modal uses approved packages for item pools, roll thresholds, and spare reloads. The player confirms stock against the character's settlement, faction, or other source. The wizard retains package rolls and tracks rounds loaded up to verified capacity separately from reserve ammunition. Additional GM-approved gear can be entered separately. [Approved starting equipment](../design/fallout-starting-equipment.md) · [Campaign equipment](../fallout-ruleset.md#starting-equipment)
- Propose allowing a GM to adjudicate local stock, named language availability, and explicitly discretionary source requirements. Record the decision, the specific option it applies to, the GM's name or account, the date, and the source or campaign ruling. Keep fixed point budgets, rank caps, and structured prerequisites enforced. The current Notes field records rulings as free text and grants no validation override. Approve eligible override categories and GM authority before adding a bypass.
