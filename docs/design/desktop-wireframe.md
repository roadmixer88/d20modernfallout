# Character sheet desktop wireframe

[Field map](field-map.md) · [Mobile wireframe](mobile-wireframe.md)

The same fictional character, Rowan Vale, appears in both wireframes. Sample values illustrate placement and interaction. Rules references will establish calculations, dependencies, and threshold behavior.

```text
+------------------------------------------------------------------------------------------+
| Rowan Vale                                  Player Alex    Character details [Edit]      |
| Level 3  /  Strong 2, Smart 1  /  Starting occupation [View]                             |
+------------------------------------------------------------------------------------------+
| Overview | Skills | Combat | Gear | Progression | Campaign & notes                       |
+---------------------------------------------------+--------------------------------------+
| OVERVIEW                                          | SKILLS                               |
| Current HP [18]    Max HP 24 [Details]            | [Search skills]  [Filter]            |
| Defense 15 [Details]   Initiative +2 [Details]    | Skill        Ranks  Total            |
| Speed 30 ft [Details]  Action Points [4]          | Search [Open]    4     +6 [Details]  |
|                                                   | [View all skills]                    |
| ABILITIES                                         +--------------------------------------+
| Ability   Score  Mod   Temporary score / mod      | COMBAT                               |
| STR       [14]   +2    [Set temporary value]      | Melee +4 [Details]                   |
| DEX       [14]   +2    [Set temporary value]      | Ranged +4 [Details]                  |
| CON, INT, WIS and CHA follow the same pattern     | Attacks [View]  Armor [View]         |
|                                                   +--------------------------------------+
| SAVES AND OTHER TOTALS                            | GEAR                                 |
| Fortitude +4   Reflex +3   Will +1 [Details]      | Carried weight [Details]             |
| Base Attack +2  Reputation +1  Wealth +3          | [View inventory]                     |
+---------------------------------------------------+--------------------------------------+
```

## Sections

| Destination | Field map groups | Content and interactions |
| --- | --- | --- |
| Overview and character details | P1-01–P1-08 | Scan HP, Defense, Initiative, Speed, Action Points, ability scores, saves, Base Attack Bonus, Reputation, and Wealth. Character details hold name, player, starting occupation, and appearance. Multiclass summary opens Progression. |
| Skills | P1-12 | Search and filter. Rows show name or specialization, ranks, and total. A row opens key ability, modifiers, training and armor penalty indicators, and class-skill context where applicable. Show class and cross-class rank caps in their advancement context. Show whole ranks and retain fractional caps. Keep the source labels for trained-only and armor penalty distinct from the class-skill marker. |
| Combat | P1-09–P1-11 | Show melee and ranged summaries and repeatable attacks, weapons, and protective items. Rows expand for statistics, equipment details, proficiency, and special properties. |
| Gear | P1-10–P1-11, P2-02 | Show carried weight and repeatable inventory rows. Include linked items and free-form entries. Jump from a linked item to its equipped details in Combat. |
| Progression | P1-01, P2-01, P2-05–P2-07 | Show class entries by level, character level and XP, feats, talents and special abilities, and FX abilities where applicable. Show linked entries and any relevant selected option or subtype. |
| Campaign & notes | P1-01, P2-01, P2-03–P2-04 | Hold campaign, allegiances, languages and read/write status, and free-form notes. Character identity stays accessible from the header. |

## Annotation

- **Editable state.** Current HP, identity text, and notes have visible labels and an accessible save or cancel path. The ability score, temporary value, and Action Points controls illustrate editing placement. Their allowed changes and limits depend on approved rules and feature requirements.
- **Computed display.** Max HP, totals, modifiers, and carried weight use text output with labeled details or provenance. Example details show contributing names, signed values, and source references where available. Display armor effects in the breakdown where the verified rules apply them. A missing input has an explicit state. Calculation and override policies belong in later rules work.
- **Linked choice.** Occupation, class, equipment, feat, talent, skill specialization, language, and FX pickers open from the pertinent section. Selected links return to their originating row. A source may establish a field as optional or constrain its selection.
- **Responsive structure.** On wide layouts use a main overview column and a secondary preview column. Preserve a reading order of character header, section navigation, overview, then previews. At narrower widths switch to the single-column [mobile flow](mobile-wireframe.md).
- **Interaction checks.** Use keyboard and visible focus to edit current HP, find a skill and inspect its total, and open the classes and feats for a multiclass character. Preserve the originating location when exiting details.
