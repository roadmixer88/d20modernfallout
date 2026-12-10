# PRD 001 · Main character sheet UI

**Status** Draft for review

**Inputs** [Field map](../design/field-map.md) · [Desktop wireframe](../design/desktop-wireframe.md) · [Mobile wireframe](../design/mobile-wireframe.md) · [Rules verification notes](../design/rules-verification.md)

## Goal

Let a player open a character, scan the values needed during play, update directly editable fields, and inspect skills, equipment, and multiclass progression. A player should be able to do the same sheet tasks on desktop and mobile.

This PRD covers the sheet for an already selected character, including reading, navigation, and editing interactions. Rules calculations and game-specific validation are separate work. Character creation, a level-up wizard, compendium authoring, and persistence architecture are outside this draft. The UI can be accepted against representative character data and supplied totals.

## Layout and navigation

Open on **Overview**. Keep the character name, level, class summary, and a Character details action visible at the top of every section. The class summary also links to Progression. The active character stays selected when navigating the sheet.

On wide screens, give Overview a main column for play stats, abilities, saves, and other totals, with Skills, Combat, and Gear previews alongside it. A preview opens the corresponding section of the current character. On narrow screens, use one column with play stats first and expandable rows for dense content. Desktop shows section navigation directly. Mobile uses a labeled section selector with the current section visible. Both expose the same six destinations.

| Destination | Default content and actions | Field map |
| --- | --- | --- |
| Overview | Put current and maximum HP, Defense, Initiative, Speed, and Action Points first. Show all six abilities with scores and modifiers. Provide temporary-value details, individual saves, base attack bonus, Reputation, and Wealth. Character details includes player, starting occupation, and appearance. | P1-01–P1-08 |
| Skills | Search by skill name or specialty and filter by supplied skill status. Keep name, ranks, total, and relevant status readable on each row. Open details for key ability, contributions, training context, and applicable penalties. Show class and cross-class caps in the advancement context and retain fractional ranks. | P1-12 |
| Combat | Show melee and ranged attack summaries. List repeatable weapons and protective items. Show attack, damage, and critical values on weapon rows and expose secondary properties in details. Show armor proficiency, equipment bonus, and applicable penalties with explicit labels. | P1-09–P1-11 |
| Gear | Show total carried weight and repeatable inventory rows with item and weight. Support linked items and free-form gear entries. Link equipped items to their Combat details. | P1-10–P1-11, P2-02 |
| Progression | Show character level, XP, class entries and levels, feats, talents, and special abilities. Group applicable FX into arcane spells, divine spells, and psionic powers. Start with inspection of class and training details. | P1-01, P1-12, P2-01, P2-05–P2-07 |
| Campaign & notes | Show campaign, ordered allegiances, languages, and notes. Show speaking and literacy separately per language. Character details remains available in the header. | P1-01, P2-01, P2-03–P2-04 |

Opening a detail view or picker preserves the originating section and row. Closing it restores focus to the triggering control and preserves the list scroll, search, and filters. Keep the section selector reachable on mobile without requiring the player to complete an edit.

## Field interactions

| Field behavior | Requirement |
| --- | --- |
| Direct edit | Current HP, identity text, campaign text, and notes have visible labels and explicit Save and Cancel actions. Save applies the accepted value and updates its other visible instances. Cancel restores the prior value. While a save is pending, prevent duplicate submission. On failure, retain the draft and show an inline error and a retry action. |
| Edit boundaries | Current HP accepts a signed whole number. Empty or malformed input shows an error and preserves the previous saved value. Ability scores, temporary scores, and Action Points can use the same editor where editing is available. When editing is unavailable, display the supplied value and its context. Skill rank editing belongs to advancement, with a training entry point from Skills. |
| Totals and details | Treat supplied totals and modifiers as display values. Details can show named signed contributions, units, and optional source references. Distinguish a supplied zero from a missing value. Use the supplied breakdown to display armor effects with the applicable stat or check. |
| Linked selections | An available occupation, equipment, feat, talent, specialty, language, class, or FX picker opens with a searchable list and a clear selection action. Confirming returns the choice to the originating field or draft. Cancel returns to the original value. Display a no-results state and a way to clear the query. |
| Repeatable rows | Inventory supports adding, editing, and removing entries. Removal acts on the selected row and provides confirmation or undo. Repeatable class, feat, equipment, and FX displays grow with the supplied entries. Show instance details such as specialty when provided. |
| Empty or unavailable data | Use a clear empty state for sections and lists. Show an add action where editing is available. For an absent breakdown, keep the total visible if supplied and tell the player its details are unavailable. |

If the player leaves an editor with changes, offer a choice to stay and finish or discard the draft. A read-only total remains legible as text and offers a separate, labeled Details control where appropriate.

## Accessibility and responsive behavior

- Use semantic headings and associated field labels. Give repeated actions context, such as “View Defense details” and “Remove bedroll.”
- Keep visible keyboard focus and a predictable order from header to navigation to content. Expose the active section, disclosure states, and validation messages to assistive technology.
- Use text alongside visual indicators for class-skill context, trained-only status, penalties, and errors. Keep the rank, total, and primary action readable when skill rows reflow.
- At 320 CSS pixels, common tasks fit without horizontal page scrolling. At 200% text size, labels, values, and actions remain reachable and legible. Narrow layouts preserve the same fields through labeled details.

## Acceptance criteria

Use the same illustrative Rowan Vale multiclass fixture at desktop and mobile widths. Include supplied totals and breakdowns, a fractional skill rank, a zero, an absent value, and a character with empty optional collections.

| ID | Scenario | Expected result |
| --- | --- | --- |
| UI-01 | Open the sheet on desktop and mobile. Visit each section using its primary navigation. | Overview opens first, the active section is apparent, all six destinations are reachable, and character identity remains visible. |
| UI-02 | Edit current HP, cancel once, then save a valid signed value. Try malformed input and simulate a save failure. | Cancel keeps the prior value. Successful save updates the overview. Input errors preserve the saved value. A save failure retains the draft and supports retry. |
| UI-03 | Find a skill by specialty, filter the list, open its breakdown, then return. | The row shows the supplied total and fractional ranks. Details distinguish training, class context, and penalties. The prior query, filter, scroll, and focus are restored. |
| UI-04 | Inspect Defense or another supplied total, including fixture cases with zero and missing data. | The total is readable without opening the detail. Available contributions show labels and signs. Zero is displayed as a value and missing data has an explicit state. |
| UI-05 | Add a linked item and a free-form entry in Gear, edit one row, then remove it. Open an equipped item in Combat. | Each action affects the intended row. Cancel abandons the draft. Removal offers confirmation or undo. The equipment link opens the matching Combat detail. |
| UI-06 | Open the class summary and inspect class entries, feats, and FX. Open Campaign & notes. | Progression displays the supplied class levels and feature instances. Relevant FX categories and empty states are accessible. Languages show speaking and literacy separately. |
| UI-07 | Repeat HP editing, Skills detail, and section switching using a keyboard and at a narrow width with enlarged text. | Focus is visible and returns to its origin when details close. Controls stay labeled and usable through reflow. Navigating away from a dirty editor offers a choice before discarding input. |

## Decisions for review

- This draft proposes explicit Save and Cancel for field edits and confirmation or undo for row removal. Review these with the desktop and mobile flows before implementation.
- Confirm which optional fields and pickers are editable in the first implementation. The layout supports a read-only state wherever the capability is unavailable.
- Define the persistence contract, eligibility rules, calculations, and advancement editing in their own work. This PRD can be evaluated with fixture data while those decisions are pending.
