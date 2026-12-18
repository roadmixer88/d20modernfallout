# Radiation, poison, disease and recovery

If a hero is dying, [stabilize them](#field-treatment-and-healing) first. Then record the hazard, when it happened, the next save and any damage already taken. Keep those deadlines running during travel and between encounters.

The main procedures below use the **2277 campaign**. Where books disagree, the comparison tables show what changes if you play by another source.

## Radiation exposure

**If an attack gives an exposure degree**, go straight to [radiation sickness](#radiation-sickness). Otherwise, determine the degree from time and intensity.

A [breached reactor](future-tech-player-starship-design.md#core-containment) counts as a moderately radioactive source even when the surrounding area is safe. Track exposure time between encounters and record any damage still due when combat ends.

1. Decide whether the hero spent time in an irradiated **area** or near a radioactive **source**. A mildly radioactive object can cause more harm than a lightly irradiated area.
2. Add the time exposed within 24 hours. Use the shortest duration that covers the total. Four visits of three rounds each make 12 rounds, so use 10 minutes.
3. Read the exposure degree below. For qualifying **total cover**, reduce it one step per full 10 points of hardness. Step down from severe to high, moderate, low, mild, then none. At none, skip the save.

| Area or source | 1 round | 1 minute | 10 minutes | 1 hour | 1 day |
| --- | --- | --- | --- | --- | --- |
| Area, light | Mild | Mild | Mild | Mild | Mild |
| Area, moderate | Mild | Mild | Low | Low | Low |
| Area, high | Low | Low | Moderate | Moderate | Moderate |
| Area, severe | Moderate | Moderate | High | High | Severe |
| Source, mild | Mild | Mild | Low | Low | Low |
| Source, moderate | Low | Low | Moderate | Moderate | Moderate |
| Source, high | Moderate | Moderate | High | High | Severe |
| Source, severe | Moderate | High | Severe | Severe | Severe |

**Example.** Twelve rounds near a highly radioactive source give high exposure. Total cover with hardness 19 reduces that to moderate. The hero rolls Fortitude against DC 18.

Source: *Even More Modern*, d20 Modern Core Rulebook PDF pp. 395–396 (enhancement pp. 8–9), Radiation Exposure. *Fallout d20 Rules*, PDF pp. 46–47, Table 4-5. *D20 Future*, PDF pp. 81–82, Table 4-1. *d20 Apocalypse*, PDF pp. 14–15. Campaign rulings FUTURE-56 and APOCALYPSE-01.

### Where the radiation tables differ

Core and Fallout agree on every shared entry. In 2277, use those values and add the moderate source row and incubation times from Future. Both “lightly radioactive” in Future and “mildly radioactive” in Core refer to the first source row. Future labels its times as minimums, but its worked example rounds up just as Core does.

| Exposure | Core and Fallout | Future |
| --- | --- | --- |
| Light area, 1 day | Mild | Low |
| Moderate area, 1 day | Low | Moderate |
| High area, 1 day | Moderate | High |
| High source, 1 day | Severe | High |
| Severe source, 1 round | Moderate | High |
| Moderate source | No entry | Low through 1 minute, moderate thereafter |

### Fallout zones and creature attacks

See [creature attacks](fallout-bestiary-player-effects.md) for the other effects of a hit and [protective equipment](guide-armor.md#pick-protection-for-the-threat) for suit effects.

Mark the zone boundaries so players can weigh a short crossing against a safer detour. For an active [fallout cloud](apocalypse-player-hazards-mutations.md#fallout-cloud), use its duration and area. The GM assigns lingering contamination an intensity from light to severe. For residual radiation from an original blast, use the [campaign era](apocalypse-player-campaign-foundations.md#postapocalypse-eras) to choose an **area intensity**. A dash means no irradiation from this table. The GM can assign other local hazards.

| Zone | Aftermath | Generation 0 | Dark Ages | New World |
| --- | --- | --- | --- | --- |
| Crater | Severe | High | Moderate | Light |
| Devastation | Moderate | Light | — | — |
| Destruction | Light | — | — | — |
| Damage | — | — | — | — |

**Flash exposure** uses one round of **source** exposure instead. Use severe intensity in the devastation zone, moderate in the destruction zone and light in the damage zone. Apply qualifying total cover.

| Trigger | Resolution |
| --- | --- |
| Within 10 feet of someone with the Glowing One trait | Count time near a mild source. This affects others. |
| Gecko, rad rat or mole rat bite | Low exposure |
| Centaur, floater, golden gecko or pig rat bite | Moderate exposure |
| Creature with Irradiate | Roll 1d10. 1–2 mild, 3–4 low, 5–6 moderate, 7–8 high, 9–10 severe. |
| Radiation Beam hit | Resolve 5d6 direct damage separately. Save at **DC 18** but use low exposure for incubation and damage. |

Source: *d20 Apocalypse*, PDF pp. 14–15, Table 1-2 and Flash Radiation Exposure. *Fallout d20 Rules*, PDF pp. 15–16, 80–82, 86 and 90. *d20 Future Tech*, PDF p. 76. Campaign rulings FALLOUT-07 and FUTURE-69.

## Radiation sickness

Roll Fortitude when exposed. On failure, apply the listed Constitution damage after incubation. Then use the [daily disease saves](#poison-and-disease) rolling the listed damage on each failure. Damage cannot fall below zero. Even a failed save can result in zero damage at mild, low or moderate exposure. Fallout marks the minimum for mild and low, Future for all three. Further exposure only worsens existing sickness if the new degree is higher.

| Degree | Fortitude DC | Incubation | Constitution damage |
| --- | ---: | --- | --- |
| Mild | 12 | 1 day | 1d4−2 |
| Low | 15 | 4d6 hours | 1d6−2 |
| Moderate | 18 | 3d6 hours | 1d6−1 |
| High | 21 | 2d6 hours | 1d6 |
| Severe | 24 | 1d6 hours | 2d6 |

**Protection in 2277.** A powered suit with its matching helmet gives +5 on Fortitude saves against radiation and airborne pathogens. For temporary protection, see [Rad-X](#chem-effects-by-dose). A level 4 Glowing One’s Ignore Radiation protects against severe radiation damage too. Continue tracking exposure and buildup. The [prestige class](fallout-player-perks-classes.md#glowing-one) and the [trait](fallout-player-traits.md) have different effects.

**Treatment.** Treat Injury works as for disease. For an existing injury, see [RadAway](#chem-effects-by-dose). Future also allows [advanced treatment](future-player-environments.md#treating-radiation-sickness) where available.

Source: *Even More Modern*, Core PDF pp. 395–396. *D20 Future*, PDF pp. 81–82, Table 4-2 and Treating Radiation Sickness. *Fallout d20 Rules*, PDF pp. 30, 46–47, 52–53 and 73–75. *Drugs in the Wasteland*, PDF p. 2. Campaign rulings FALLOUT-17, FALLOUT-23 and FALLOUT-29.

## Poison and disease

**Check immunity first.** A creature is immune to its own natural poison. Nonliving creatures and creatures without a metabolism are immune to poison. Check the creature’s entry for additional immunities before rolling a save (Core p. 215).

| Step | Poison | Disease |
| --- | --- | --- |
| On exposure | Fortitude against the poison DC. Failure causes the initial effect. | Fortitude against the disease DC. Failure starts incubation. |
| Next check | Usually one minute later, even if the first save succeeded. Failure causes the secondary effect. | Apply initial damage after incubation. Save daily thereafter. Each failure causes secondary damage. |
| Treat Injury with a medical kit | DC 15, attack action. Add caregiver ranks to the secondary save on success. | DC 15, 10 minutes. Add caregiver ranks to a save against disease effects after initial contamination on success. |
| Recovery | Follow the poison profile for lasting effects. | Two consecutive successful daily saves end ordinary disease. |

Specific profiles take precedence. In the [Core disease table](core-player-hazards.md#table-7-11-diseases), a starred secondary effect requires another save to avoid permanently draining one point of the marked ability instead of damaging it. Track drain separately from temporary damage.

### Rat bites and rad scorpion venom

**Fallout attacks.** A lesser rad scorpion sting has DC 18 and deals 1d6 Strength damage at each failed save. A greater one uses DC 26 and 1d8. A rat bite can instead cause filth fever, DC 12, with 1d3 days of incubation and 1d3 temporary damage each to Dexterity and Constitution. See [creature attacks](fallout-bestiary-player-effects.md) for grabs, tramples and other physical effects.

Source: *d20 Modern Core Rulebook*, PDF pp. 75–76 and 215–216, Treat Injury, Poison and Table 7-11. *Fallout d20 Rules*, PDF pp. 85 and 88.

### Ordinary disease or Apocalypse supervirus

Use the profile selected for the encounter. For example, the two smallpox profiles differ throughout.

| Smallpox profile | Fortitude DC | Incubation | Effects |
| --- | ---: | --- | --- |
| Core | 15 | 2d4 days | Initially 1 Str and 1 Con, then 1d2 Str and 1d2 Con on failed daily saves |
| Apocalypse | 20 | 2d8 days | 1d3 Con damage per day for 4d4 days, then survivors recover. Carrier duration 2d6 days. |

Apocalypse [superviruses](apocalypse-player-hazards-mutations.md#superviruses-in-play) can make a hero a carrier even on a successful initial save. For a profile with a carrier duration, apply that duration after incubation if the save succeeded by five or fewer. Unless the profile specifies another recovery rule, two consecutive successful daily saves end the disease. Recovery grants immunity to the original form.

### Lassa Fever in 2277

This profile uses DC 25, 2d10 days of incubation and no carrier duration. The hero is nauseated and loses 1d3 Strength to drain per failed daily save. At Strength 0 the hero cannot move and is effectively comatose. Each further failed daily save drains 1d3 Constitution. The campaign specifies the amount of Constitution drain.

Source: *d20 Modern Core Rulebook*, PDF p. 216, Table 7-11. *d20 Apocalypse*, PDF pp. 53–55, Virulence and supervirus profiles. Campaign ruling APOCALYPSE-09.

## Chem addiction and withdrawal

In 2277, resolve differences [one chem at a time](#chem-variants-by-source). In other campaigns, use Core where it covers the rule. Otherwise, agree on a formulation and recovery schedule before use. Neither supplement automatically takes priority.

**2277.** Track each named chem separately, including combinations. Roll addiction once per eligible dose. Start the reuse clock with the dose that causes addiction. A new dose of that chem resets the clock. Missing the deadline triggers withdrawal once for that interval. It ends as soon as the character takes another dose of that chem, recovers from addiction or reaches the end of the listed duration. Expiry alone does not cure addiction. Track crashes separately even for nonaddictive chems.

| Check | 2277 | Fallout d20 Rules | Drugs in the Wasteland |
| --- | --- | --- | --- |
| Reuse | Use the chem’s own interval | Every 24 hours | Every 24 hours or weekly by entry |
| Withdrawal after a missed dose | Earliest of reuse, recovery or listed expiry | Begins immediately and lasts until the next dose | Until the next dose |
| Resist when present, addicted / recovered | Will DC 25 / 20 | Will DC 30 / 25 | Will DC 25 / 20 |
| Cold turkey | Five successful daily Fortitude DC 30 saves | Daily DC 30 for one week | Daily DC 30 for five days |
| Buffout addiction | 20% | 25% | 20% |

**Drugs in the Wasteland** lists medical care, Fixer and Addictol as alternatives to quitting cold turkey.

**Recovery in 2277.** A failed save keeps progress. Reuse resets it. Before that day’s save, Treat Injury DC 20 lowers the Fortitude DC to 25 on success. For temporary relief or an immediate cure, see [Fixer and Addictol](drugs.md#new-and-completed-chem-entries).

**Combining chemical traits.** Flower Child halves addiction risk and the duration of timed aftereffects, including withdrawal and crashes. It leaves benefits and reuse deadlines unchanged. Multiply its effects with Chemical Resistance or Chemical Reliant before capping the risk at 100% and rounding down to a whole percentage. With Flower Child alone, Jet has a 45% addiction chance and 30 minutes of withdrawal. With Chemical Resistance too, those become 22% and 15 minutes (Fallout pp. 15, 18, FALLOUT-49).

Source: *Fallout d20 Rules*, PDF pp. 52–53. *Drugs in the Wasteland*, PDF pp. 1–2. Campaign rulings FALLOUT-01, FALLOUT-02 and DRUGS-01 through DRUGS-04.

## Chem effects by dose

**2277 timing.** For After Burner, Buffout, Jet, Mentats, Orange Mentats, Psycho and RadAway, apply withdrawal penalties only when an addicted user misses the [reuse deadline](#chem-addiction-and-withdrawal). For example, Jet’s benefits end after 5 hours without a crash. Its one-hour penalty starts only if an addicted user misses the 24-hour deadline. Mutie’s save and both Voodoo crashes occur when the dose wears off.

Prices come from Fallout, in local currency. A missing price does not imply free access. Check [local stock](../fallout-ruleset.md#wasteland-chems-and-addiction-treatment) before buying. See [healing items](#healing-items) for powders, packs and stimpaks, or [additional chems](drugs.md#new-and-completed-chem-entries) for Fixer, Addictol, Med-X and combinations.

| Chem | Price | Effect | Addiction / reuse | Withdrawal or delayed effect |
| --- | ---: | --- | --- | --- |
| After Burner | 350 | +1 Str and Dex for 1 hour | 30% / 24 hours | −1 Str and Dex for 1 hour |
| Buffout | 200 | +2 Str and Dex, +3 Con for 24 hours. Adjust HP for Con. | 20% / weekly | −2 Str and Dex, −3 Con for 48 hours. Sleep does not shorten this. |
| Jet | 100 | +1 Str and Dex, +10 ft. movement for 5 hours | 90% / 24 hours | −1 Str and Dex, −10 ft. movement for 1 hour |
| Mentats | 280 | +2 Int, +2 enhancement to Cha, +2 Spot, Listen and Search for 24 hours | 20% / weekly | −2 Int for 12 hours awake or 8 hours of sleep |
| Orange Mentats | — | +2 Wis and Int, +1 Cha, +2 Spot, Listen and Search for 24 hours | 40% / weekly | −2 Wis and Int for 12 hours awake or 8 hours of sleep |
| Mutie | 2,000 | +4 Str and Con, −4 Cha and Int for 12 hours | None | At expiry, Fortitude DC 15 or take 2d6 damage once |
| Psycho | 400 | +3 Str and Dex, −3 Int and DR 5 for 6 hours. Reduce each instance of HP damage to a minimum of 0. Use only the highest applicable flat reduction. | 30% / 24 hours | −3 Str and Dex for 12 hours awake or 8 hours of sleep |
| RadAway | 1,500 | Removes radiation damage, leaves mutations intact | 10% / 24 hours | −2 on all rolls for 2d6 hours in withdrawal. While addicted take −5 on Fortitude saves against radiation. |
| Rad-X | 300 | +2 Fortitude against radiation per dose, maximum +10. Each dose expires separately after 1 hour. | None | None |
| Voodoo | 400 | +2 Dex, +2 on d20 rolls and 1d8 temporary HP for 1 hour | None | Remove remaining temporary HP from the dose, then −2 Dex and −2 on d20 rolls for 1 hour |
| Voodoo Plus | — | +3 Dex, +2 on d20 rolls and 2d8 temporary HP for 30 minutes | None | Remove remaining temporary HP from the dose, then −3 Dex and −2 on d20 rolls for 1 hour |

**Overlapping doses.** A fresh Voodoo ends an ongoing Voodoo crash, restarts the hour and replaces the remaining temporary HP with a fresh roll. Track each Plus dose and crash separately. Across both formulations use the highest active bonus to each statistic and the highest remaining temporary HP. Spending those HP reduces all overlapping pools.

**Psychotic in 2277.** Psycho gives +6 Strength and Dexterity, −6 Intelligence and DR 10. Withdrawal gives −1 Strength and Dexterity. Keep the usual addiction chance and timing (Fallout pp. 19, 52–53).

**Damage reduction in 2277.** Use the highest ordinary reduction per hit. Add Hide of Scars once for nonfire damage and Smart Survival once when you spend the action point. With Psycho and Smart Survival, a hit for 12 deals 2 damage (Core p. 177, Fallout pp. 18, 52–53, FALLOUT-55).

### Chem variants by source

**When penalties begin.** In *Fallout d20 Rules* (pp. 52–53), the penalties follow the dose even without addiction. After Burner wears off after 1 hour, Jet after about 5 hours, Psycho after 6 hours, and Buffout and standard Mentats after 24 hours. *Drugs in the Wasteland* (p. 1) lists these penalties under withdrawal, triggered when an addicted character misses the next dose.

| Chem | Fallout d20 Rules | Drugs in the Wasteland |
| --- | --- | --- |
| Buffout | Calls Dexterity “Agility” | Uses Dexterity |
| Mentats | +1 to Charisma-related skills | +1 to Charisma. The campaign reads the addiction figures of 20 and 40 for standard and Orange Mentats as percentages. |
| Mutie | Endurance DC 15 or 2d6 damage | Fortitude DC 15 or 2d6 bleeding damage |
| Mutagenic Serum | Kills a mutant target. This is a separate item from Mutie. | No corresponding entry |
| Psycho | DR 5 | DR 5 with no specified exception. In 2277 it applies to all damage types. |
| RadAway | Takes about an hour to administer. Treatment amount unspecified. −2 on actions for 2d6 hours afterward. | Removes all radiation damage. Lists −2 on all rolls for 2d6 hours under withdrawal. |
| Rad-X | No duration given | No duration given |
| Voodoo | 30 minutes, +2 on all rolls, then −2 on all rolls during the hour-long crash | 1 hour, bonus and crash penalty apply to d20 rolls |
| Voodoo Plus | No corresponding entry | No addiction or reuse values given. The campaign keeps the crash without an addiction roll. |

Source: *Fallout d20 Rules*, PDF pp. 52–53. *Drugs in the Wasteland*, PDF pp. 1–2. FALLOUT-01, FALLOUT-02, FALLOUT-23, FALLOUT-42, DRUGS-03, DRUGS-04 and [2277 repeat use](../fallout-ruleset.md#decisions-at-the-table).

## Field treatment and healing

**Stabilize first.** Check [HP thresholds and massive damage](core-combat-part-3.md#injury-and-death). An unaided dying hero rolls Fortitude DC 20 each round, losing 1 HP on failure. With a medical kit, a caregiver can stabilize the hero as an attack action with Treat Injury DC 15. Stabilization stops the loss without restoring HP or consciousness. See [waking and recovery](core-combat-part-3.md#stable-characters-and-recovery) for the hourly and daily checks. Reviving takes a separate DC 15 attack action with a first aid or medical kit. Stabilize an unconscious patient at −1 HP or lower before reviving them.

| Care | Recovery up to normal maximum |
| --- | --- |
| Treat Injury DC 15, medical kit, full-round action | 1d4 HP, one success per patient per day |
| Eight hours of sleep | Character level in HP and 1 point of temporary ability damage |
| Complete bed rest for 24 hours | Twice character level in HP and 2 points of temporary ability damage |
| Long-term care, medical kit, daily DC 15 and complete rest | 3 HP per character level or 3 points of temporary ability damage. Allow 30 minutes per patient, up to the caregiver’s ranks in patients. |

Rest, medical care and magic cannot raise HP above the normal maximum. At 5th level, 2277 uses **10 HP** for complete bed rest. The Core example gives 7, but its twice-level rule gives 10. See [Treat Injury](core-skills-part-3.md#treat-injury) and [field treatment and evacuation](../fallout-ruleset.md#field-treatment-stabilization-and-evacuation).

### Healing items

None of these items requires an addiction roll. Track the delayed effects separately from healing.

| Item | Fallout price | 2277 and Drugs in the Wasteland | Fallout d20 Rules | Delayed effect in both books unless stated |
| --- | ---: | --- | --- | --- |
| Healing Powder | 100 | 1d8 HP | 1d8−1 HP | For one hour, −1 on attacks and skill checks in 2277 and Drugs, −1 on actions in Fallout |
| Stimpak (Stimpack) | 150 | 1d8+1 HP | 1d8+1 HP | Thirst for 10 minutes in Drugs and 2277 only |
| Super Stimpack | 500 | 2d8+2 HP | 2d8+1 HP | Lose 1d4−1 HP after one hour |
| Trauma Pack (Trama Pack in Drugs) | 600 | 3d8+3 HP | 3d8+1 HP | Lose 2d4−1 HP after one hour |
| Ultra Stimpack | 1,000 | Full HP | Full HP | After 1d6 hours, Fortitude DC 15. Lose the amount healed on failure or half on success. |

**Glowing One in 2277.** From class level 7, multiply the healing roll by ¾ and round down before applying the HP cap. This includes Healing Powder. Ultra Stimpack restores ¾ of missing HP, rounded down. With 7 HP missing it restores 5 HP, then costs 5 HP on a failed save or 2 on success. The Glowing One starting trait alone leaves healing unchanged (Fallout pp. 30–31).

**Herbal Master in 2277.** After successfully restoring HP with Treat Injury, a level 5 Shaman can spend one dose of Healing Powder for an extra 1d8 HP without the usual penalty. Each patient can benefit once per 24 hours.

Source: *d20 Modern Core Rulebook*, PDF pp. 75–76 and 142–143, Treat Injury and Healing. *Fallout d20 Rules*, PDF pp. 39 and 52–53. *Drugs in the Wasteland*, PDF pp. 1–2. Campaign rulings CORE-22, FALLOUT-01 and FALLOUT-32.
