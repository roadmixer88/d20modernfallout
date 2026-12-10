# Character sheet mobile wireframe

[Field map](field-map.md) · [Desktop wireframe](desktop-wireframe.md)

This wireframe uses Rowan Vale from the desktop design. Numbers are illustrative. The single-column layout keeps frequent play actions near the top.

```text
+--------------------------------------+
| Rowan Vale             [Details]     |
| Level 3  /  Strong 2, Smart 1        |
| [Section: Overview          v]       |
+--------------------------------------+
| Current HP        [18]               |
| Max HP 24         [HP details]       |
| Defense 15        [Details]          |
| Initiative +2     [Details]          |
| Speed 30 ft       [Details]          |
| Action Points     [4]                |
+--------------------------------------+
| Abilities                       v    |
| STR   [14]   +2   [Temporary]        |
| DEX   [14]   +2   [Temporary]        |
| More ability rows below              |
+--------------------------------------+
| Saves and other totals          >    |
| Fortitude +4 / Reflex +3 / Will +1   |
+--------------------------------------+
| Skills                           >   |
| Search +6                            |
| Combat                           >   |
| Melee +4 / Ranged +4                 |
| Gear                             >   |
| Carried weight [Details]             |
+--------------------------------------+
```

```text
+--------------------------------------+
| [Back to Skills]          Search     |
| Total +6                             |
| Ranks 4 [View training]              |
| Key ability and contribution         |
| Other contributions                  |
| Class or training context            |
| Applicable penalty indicators        |
| [Sources]                            |
+--------------------------------------+
```

## Section selector

| Destination | Shows and opens |
| --- | --- |
| Overview | Play stats, abilities and temporary scores, saves, Base Attack Bonus, Reputation, and Wealth. Character details above the selector opens identity, player, linked occupation, and appearance. |
| Skills | Search, filters, class and cross-class rank caps, and tap-to-expand rows showing skill specializations, ranks, totals, modifiers, class/training context, and penalty indicators. |
| Combat | Melee and ranged totals plus repeatable attack, weapon, armor, and protective item rows. |
| Gear | Inventory and total carried weight. Open item rows for details and linked equipment. |
| Progression | Level and XP, class entries, feats and training, talents and special abilities, and FX abilities when applicable. |
| Campaign & notes | Campaign, allegiances, languages and read/write status, and notes. |

## Annotation

- **Editable state.** Use labeled controls for current HP, the temporary score interaction, and other fields confirmed as editable. Save/cancel or inline confirmation restores focus near the edited field. Keep validation messages beside their controls and visible after reflow.
- **Computed display.** Tapping a total's Details action opens a full-width view or disclosure with contributions and sources. The Back action returns to the original row. The layout supports missing values and multi-line labels at narrow widths.
- **Linked choice.** Full-width search and selection supports compendium choices and returns the selected value to the originating section. Keep the parent label visible. Provide campaign-specific options when the selected rules establish them.
- **Navigation.** The section control exposes all desktop destinations. Previews open the same sections and preserve the active character. Dense tables become expandable labeled rows, with totals and primary actions visible before expansion.
- **Interaction checks.** At a narrow width with enlarged text, update current HP, inspect and close the Search breakdown, and navigate to class progression, FX, and campaign notes using the section selector. Keep Skill rank editing within the approved advancement flow.
