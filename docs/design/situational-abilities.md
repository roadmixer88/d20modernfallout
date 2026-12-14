# Situational abilities

Open **Situational abilities** in Overview, Skills or Combat. The menu follows the active character's talents and class levels. Each option shows the situation, duration, cost, relevant limits and PDF source. Choose any required recipient, skill or attack before activating. A check uses the character's current modifiers. The roll history records the result. A failed check spends the listed cost and use.

- A one-use modifier stays available until the corresponding sheet roll. Free-form dice rolls have no declared skill or attack and leave the modifier available.
- **Next round** advances the current character. **End** removes a particular effect. Some abilities cause fatigue at expiry. To avoid it with Ability Surge, choose **End without fatigue** before advancing the last round.
- **End combat** ends combat, round and pending roll effects on that character and resets combat uses. Manually sustained effects and existing fatigue remain. **New day** also ends sustained abilities and resets daily uses. **New week** also resets weekly uses. These controls do not advance ordinary doses or change spent action points.
- Choose allies from characters saved in this browser. Activation updates the recipients and keeps the acting character selected. Each ally advances their own rounds. Another player's browser receives no updates.

## Roll history

Use **Spend 1 AP** on the latest eligible check before the outcome is known. Expand Roll history on a narrow screen. The breakdown records the dice, kept bonus and applicable Faith modifier. The normal allowance of one point each round is shared with feature costs. Daredevil 4 allows two. The Future feat Action Boost changes the die size independently. No Sweat adds another die. Advancing time closes that character's last roll. Checks that immediately resolve an effect are already closed.

- **Cheat Fate** replaces the roll even when the result is worse. **Blind-Fight** offers a reroll on a custom 1d100 for a failed melee concealment check. Dual Brains keeps the better Will die automatically.
- **Action Trust** uses a local Field Officer's point and adds both d6s. Verify sight, hearing and the officer's agreement. Use **Transfer action points** to give points to a consenting level 10 Field Officer. The officer's own sheet tracks their round.
- Rolling Initiative sets a saved count. **Sudden Action** changes that count for the encounter. **End combat** clears it.

## Specialized actions

- For **Defensive Roll**, enter the qualifying damage after reduction and before temporary HP. The sheet rolls Reflex and applies the damage. Do not enter the same hit again in Combat.
- Choose a local patient for surgery or a medical miracle. Declare kit access and elapsed time. Surgery rolls duration, applies healing on success and tracks fatigue. A failed medical miracle permanently blocks further attempts on that patient. Stamina can restore a selected temporary score when it represents damage.
- **Scientific Improvisation** uses the selected Craft skill and comparable purchase DC. On success, **Use item** starts the round timer. Record the actual item and its use at the table.
- Random recipient limits are rolled before selection and saved through reload. Poison cures and Commanding Presence match named conditions. Clearing a saved custom condition switches it off. The sheet keeps the original definition.

## Table decisions

Players declare range, timing, eligible opponents and other circumstances. End a target-specific bonus before rolling against a different target. Selected Knights in a Paladin's aura are treated as retainers. The GM resolves opposing saves and external recipients. Where half a class level yields zero rounds, the menu flags the duration for GM review. Change Target Species accepts previously encountered, GM-approved choices. Players declare fruit consumption and elapsed time for effects measured in minutes or hours.

## Verification

Use Rowan's Extreme Effort, roll Dexterity, then Jump. Only Jump spends the bonus. Try a Soldier's Tactical Aid on another local character, switch sheets and advance two rounds at Soldier 4. The sheet integration tests also exercise Leadership, Exploit Weakness, one-hit damage reduction and stacking.

- *D20 Modern - Core Rulebook.pdf*, PDF pp. 22–32, 37, 75–76, 81, 133, 141, 149 and 167–188
- *Fallout d20 Rules.pdf*, PDF pp. 20–45
- *D20 Future.pdf*, PDF pp. 12 and 18–35
- *d20 Apocalypse.pdf*, PDF pp. 43, 61–63 and 85
- *D20 Modern – Past.pdf*, PDF pp. 35–36

The individual descriptors in `packages/rules/*-activations.js` carry page-level references. The shared lifecycle in `packages/rules/activations.js` stores active effects in conditions and counters in abilityUses. Character storage remains local and the HTTP API stays read-only.
