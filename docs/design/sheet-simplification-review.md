# Character sheet simplification review

Reviewed build `745b60b` against the [original desktop layout](desktop-wireframe.md) and [mobile layout](mobile-wireframe.md). These are recommendations for the next refactor. They do not change campaign rules or approve feature deletion.

## Designer review

### Gear first

The [Gear view](../../apps/web/src/views/gear.jsx) puts nine specialist components between Weapons and the first owned weapon, then four acquisition controls before owned armor. Which controls appear depends on the character and available actions. Collapsing each tool still leaves a list of headings to scan.

**Proposed order**

1. **Gear** and **Add item**. Show carried weight, load, active penalties and missing weights. Expand for threshold math.
2. **Weapons, Armor, Consumables, Inventory**. Start each group with owned items. Show name, quantity, weight, equipped or stored state, and the applicable Equip, Unequip or Use action. Keep the reason for a blocked action near it.
3. **Item details**. Keep editing, storage, linking, ammunition, fitting and export with the relevant item. Keep the jump to equipped details in Combat. Show confirmation for removal and feedback beside the changed row.
4. **Other tasks**. Place trade and cargo after inventory. Show ongoing consequences such as overload at the top even when their controls are closed.

**What to consolidate or retire**

| Current pattern | Recommendation |
|---|---|
| Catalog navigation, embedded catalog, custom buttons and free-form entry | Use one Add item entry on Gear. Start with catalog search and offer custom or quick text entry there. Preserve the category when adding from an empty group. |
| Named acquisition controls such as the improvised shield | Retire the standalone button once adding the same item from the catalog preserves its properties. Check for unique fields before removing a form. |
| Weapon-specific calculators and reference panels | Put weapon setup on the item and attack effects with the attack. Send read-only reference text to the relevant manual entry. |
| Manual withdrawal entry among consumables | Place it with Conditions. Keep tracked dose effects and stock changes connected to Use. |

### Other tabs

| Tab | First things a player should see | Move out of the way |
|---|---|---|
| [Combat](../../apps/web/src/views/combat.jsx) | Initiative, active restrictions, unresolved rolls, equipped attacks, damage and armor | Put the weapon rows before action reference, size, senses, movement, cover and special maneuvers. Reveal choices that affect a roll before committing it. Keep active choices visible with a way to clear them. |
| [Skills](../../apps/web/src/views/skills.jsx) | Search, one filter including favorites, skill name, rank, signed total, training restrictions and roll | Move situational tools below search or into the relevant skill. Keep manual adjustments and breakdowns in details. Show rank caps when buying ranks. The original mobile layout also shows caps here, so removing that line is a proposed departure. |
| [Overview](../../apps/web/src/views/overview.jsx) | Current and temporary HP, Defense, Initiative, Speed, Action Points, active effects, saves and quick rolls | Keep play stats together. Put rest and recovery after them, weather and special checks with related details, and condition entry under Add condition. Keep urgent injury decisions visible. |

## Simulated player review

The tester used Rowan Vale in an isolated browser session as a regular d20 player unfamiliar with the app. All four tasks succeeded. This was one browser layout. Mobile, specialist workflows and human player preferences remain untested.

| Tab | What happened | Player recommendation |
|---|---|---|
| Gear | Nine specialist panels preceded the only weapon, a Club. Four more preceded the Leather jacket. The tester unequipped and re-equipped the Club, used the last Field rations and added Chalk. Weight changed from 9 to 7 to 8 lb. No Undo was visible after Use. | Keep automatic weight and quantity changes. For a routine use, offer a short Undo where the full effect can be reversed safely. For actions with lasting consequences, explain them before spending the item. |
| Overview | Found 18/24 HP and rolled 17 for Initiative. Full attack and defense choices competed with quick rolls. | Pair current and maximum HP. Keep favorite rolls. Put routine rest and treatment in HP details and leave full attack setup in Combat. Show Jinxed controls only when relevant. |
| Skills | Vehicle speed came before search. Searching Survival and rolling 12 was easy. | Leave search and roll behavior intact. Show speed during vehicle play. |
| Combat | Rolled 6 with the Club. The shared roll history made results easy to follow. | Keep Attack and Damage together. Put radiation inside damage handling and group optional modifiers. |

## Recommended sequence

Start by moving owned Gear above acquisition tools and consolidating Add item. Then prioritize equipped attacks in Combat and search in Skills. Make a smaller pass over Overview to group HP and trim quick-roll setup. Recheck those tasks before deleting any specialist workflow. The playtest established that these tools compete with ordinary tasks, but did not establish how often specialist characters use them.

## Gear follow-up

The first Gear pass puts owned rows first and keeps weight, current load and penalties visible. **Add item** opens inline search, full catalog access, custom and free-form entry, and specialist acquisitions. Trade and cargo, weapon tools and manual withdrawal remain available below inventory. Returning directly from equipped details in Combat reopens the original Gear row.

The simulated tester repeated the Rowan tasks in the rendered sheet with isolated storage. No acquisition panels came between Weapons and the Club. The tester unequipped and re-equipped it, consumed the last ration, added one pound of Chalk and located the PL 7 weapon tools. Weight went from 9 to 7 to 8 lb. The tester still wanted an Undo for the last ration. This pass leaves Use behavior unchanged.

The coordinator separately checked the production build in a browser at 1280 and 375 pixels wide and repeated the inventory actions at 375 pixels. The sample rows and add controls fit without horizontal scrolling. Automated tests cover Escape, retained catalog search, and returning to the selected item from Combat.

## Combat follow-up

Equipped attacks and damage rolls precede generic rolls, special attacks and reference material. Incoming, nonlethal and radiation damage have separate expandable controls. Pending massive damage saves remain visible, and the radiation summary shows recorded Constitution damage.

The simulated tester found the Club rolls and initiative and verified that fighting defensively appeared in the summary and attack breakdown. The tester found three similar option labels confusing. The revised labels are **Abilities and effects**, **Target and modifiers** and **Weapon settings**. Browser checks covered the sample weapon rolls and the 375-pixel layout, including a fix for wrapping weapon names.

## Skills follow-up

Search and one filter come first. Favorite stars, totals and rolls stay on each skill row. Field activities and Workshop and facilities open below the results and matching ability checks. Their shortcuts show active effects, vehicle penalties, pending checks and the current project. Back to skills restores search focus without clearing the query or filter. Advancement rank caps remain available in a collapsed section.

The simulated tester found, starred and rolled Survival, filtered to Favorites, checked the vehicle penalty and returned from both panels without losing the filter. Rowan had no eligible workshop projects, so the panel now names the feats that unlock them. Browser checks at desktop and 375-pixel widths covered the list layout. On mobile, setting Highway changed Rowan’s Survival total from +2 to +0 and the shortcut showed the −2 penalty after returning to search.

## Overview follow-up

Current and maximum HP sit together. Injury decisions and pending actions stay visible, while routine recovery sits under Rest and treatment. Quick Rolls keeps weapon attacks, damage and favorite skills accessible alongside a shortcut to Combat.

The simulated player starred and rolled Survival, rolled Initiative and a Club attack, added Fog, and found both recovery previews and Full attack. The player found the two options labels easy to confuse, so the shared controls now say Full attack and tactics. A separate browser check covered desktop and 375 px layouts and a phone-width Initiative roll.

## Cross-tab consistency pass

- Set targets and shared attack modifiers in Combat. Overview shows active choices and a clear action alongside quick rolls. Pending follow-ups remain available.
- Both attack lists offer Equip in Gear when empty. View in Combat opens the equipped item, and returning to Gear restores the row.
- Gear removal returns focus and feedback to the original category. Undo restores one unit for tracking-only supplies while the unchanged row still has its use message. Healing, treatment and other effects have no Undo.
- Skills puts up to four filtered results above activity shortcuts. Active effects, current projects and longer lists keep shortcuts near search.

## Checks for the refactor

- On a phone and by keyboard, reach an owned weapon, skill search and equipped attack without crossing unrelated configuration controls. Check both a new character and one with an extensive inventory.
- Equip a weapon, open its Combat details, then return to the same inventory position. Cancel an edit and verify focus returns to the invoking control.
- Use a consumable once. Verify one deduction, visible effects, updated weight, and the same result after reload. Verify an unavailable action explains why and spends nothing.
- Check an untrained skill and a restricted attack. The player should see the restriction before rolling and be able to explain the total without opening a separate rule tool.
- Before retiring any automation, compare the old and new result on a saved character. Preserve saved item identities, special properties, manual adjustments and outstanding choices.
