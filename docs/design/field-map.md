# Character sheet field map

The [d20 Modern Character Record Sheet](../../raw/D20%20Modern%20-%20Charsheet.pdf) is the UI reference. Page numbers below refer to PDF pages. Both pages were checked against Poppler renders and embedded text extracted with pdfplumber. The other PDFs under `raw/` supply the rules references. Use the field labels and groupings below to guide display and input design.

Proposed placement appears in the [desktop wireframe](desktop-wireframe.md) and [mobile wireframe](mobile-wireframe.md). Confirm rule behavior, formulas, and validation against the rules PDFs.

## Page 1

| ID | Sheet group | Fields and printed structure | Proposed UI treatment |
| --- | --- | --- | --- |
| P1-01 | Identity | Character name, player, class, character level, starting occupation, age, gender, height, weight, eyes, hair, skin | Name and class/level summary in the character header. Player, occupation, and appearance in character details. Open progression from the class summary. |
| P1-02 | Abilities | Strength (STR), Dexterity (DEX), Constitution (CON), Intelligence (INT), Wisdom (WIS), Charisma (CHA). Each shows ability score, ability modifier, temporary score, and temporary modifier. | Show the primary value and modifier together. Put temporary values in accessible detail within each ability. |
| P1-03 | Hit points | Total and current HP | Put current and total HP at the top. Provide direct access to changing current HP. |
| P1-04 | Defense | Total. Printed component labels include 10, class bonus, equipment bonus, Dex modifier, size modifier, miscellaneous bonus, and armor penalty. | Put the total on Overview. Offer an expandable breakdown with signed values and source labels. |
| P1-05 | Initiative | Total, Dex modifier, miscellaneous modifier | Show the total on Overview and offer an expandable breakdown. |
| P1-06 | Base attack and speed | Base attack bonus and speed | Show speed on Overview. Show base attack bonus near combat and progression detail. |
| P1-07 | Saving throws | Fortitude with Constitution label, Reflex with Dexterity label, Will with Wisdom label. Each shows total, base save, ability modifier, and miscellaneous modifier. | Present three scan-friendly totals with named breakdowns. |
| P1-08 | Character resources | Reputation, Action Points, Wealth Bonus | Keep the three values individually labeled in Overview or character resources. |
| P1-09 | Attacks | Melee and ranged attack bonus. Each has total, base attack bonus, ability modifier, size modifier, and miscellaneous modifier. The sheet prints STR for melee and DEX for ranged. | Put the two attack summaries in Combat, with breakdowns available on demand. |
| P1-10 | Weapon entries | Weapon, total attack bonus, damage, critical, range, weight, type, size, special properties. The sheet has four repeated blocks. | Use a repeatable combat list. Keep name, attack, damage, and critical visible and open secondary fields in detail. |
| P1-11 | Armor or protective item | Item, type, equipment bonus, proficient yes/no, armor penalty, weight, speed, size, Max Dex, special properties | Group the equipped item's summary and expanded details. Give proficiency and armor penalty explicit labels. |
| P1-12 | Skills | Two Max Ranks slots divided by a slash. Per row, cross-class checkbox, skill name, key ability, skill modifier, ability modifier, ranks, and miscellaneous modifier. Printed markers indicate trained-only skills and possible armor penalties. There are named, specialized, and blank skill rows. | Group in a dedicated Skills view. Expose skill name, total, ranks, and status on scan. Show all contributions in the row detail. Give specialized and additional skills repeatable entries. |

### Page 1 skill labels

| Key ability as printed | Skills |
| --- | --- |
| STR | Climb, Jump, Swim |
| DEX | Balance, Drive, Escape Artist, Hide, Move Silently, Pilot, Ride, Sleight of Hand, Tumble |
| CON | Concentration |
| INT | Computer Use, Craft (specialty), Decipher Script, Demolitions, Disable Device, Forgery, Investigate, Knowledge (specialty), Navigate, Repair, Research, Search |
| WIS | Gamble, Listen, Profession, Sense Motive, Spot, Survival, Treat Injury |
| CHA | Bluff, Diplomacy, Disguise, Gather Information, Handle Animal, Intimidate, Perform (specialty) |
| Dash | Read/Write Language (language), Speak Language (language) |

The printed trained-only marker appears beside Decipher Script, Demolitions, Disable Device, Handle Animal, Investigate, Pilot, Repair, Sleight of Hand, and Tumble. The printed armor-penalty marker appears beside Escape Artist, Hide, Jump, Move Silently, Swim, and Tumble. Provide text labels for these indicators.

## Page 2

| ID | Sheet group | Fields and printed structure | Proposed UI treatment |
| --- | --- | --- | --- |
| P2-01 | Campaign and advancement | Campaign and experience points | Place campaign in Campaign & notes and experience points in Progression. |
| P2-02 | Gear | Repeated item and weight pairs, total weight carried | Use a repeatable inventory list with a nearby total. |
| P2-03 | Allegiances | Three blank lines under Allegiances | Use a list of entries with an expandable detail if needed. |
| P2-04 | Languages | Repeated language and Read/Write? pairs | Group literacy with each language and make the status legible independently of color or symbols. |
| P2-05 | FX abilities | Arcane spells, divine spells, and psionic powers, each with blank entry rows | Provide separately labeled categories in the character's features area when relevant. |
| P2-06 | Feats | Named checkboxes with indentation, repeatability marker footnotes, and three blank rows | Use a repeatable feat list with entry detail. Allow the design to expose a distinction between a feat name and its selection or instance details where supported by the rules. |
| P2-07 | Talents or special abilities | Blank lines in a shared block | Preserve both categories in the features view, with repeatable entries and room for descriptions. |

The Feats checklist supplies labels and examples of indented presentation for the wireframe. Use verified rules references when populating feat data or defining relationships between entries.

## Rules verification handoff

See [rules verification](rules-verification.md) for page citations, a worked multiclass example, and the register of local rules references. Apply these findings to the UI drafts.

- **Skills.** Label the paired rank caps Class and Cross-class and show whole ranks even when the cap is fractional. Keep the cap from held classes distinct from the cost of investing during advancement. Show class-skill context, trained-only status, and applicable penalties independently. The printed skill markers above describe the paper sheet. Verify current status from the rules entries.
- **Defense and armor.** Keep the printed Defense armor-penalty label in the source inventory. In the UI, show applicable Defense contributors and put armor check penalties with the checks they affect.
- **Advancement.** Open repeatable class entries from the character-level summary. The paper sheet supplies one Class line.
- **Languages.** Show speaking and literacy separately on each language row and link to the relevant acquisition details.
- **Feats.** Use individual rules entries to establish prerequisites, repeatability, and stacking. Show the selected specialty or other instance details where relevant.
