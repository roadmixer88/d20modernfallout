# Radiation, poison, disease and recovery

If a hero is dying, [stabilize them](#field-treatment-and-healing) first. Then record the hazard, when it happened, the next save and any damage already taken. Keep those deadlines running during travel and between encounters.

The main procedures below use the **2277 campaign**. Where books disagree, the comparison tables show what changes if you play by another source.

## Radiation exposure

**If an attack gives an exposure degree**, go straight to [radiation sickness](#radiation-sickness). Otherwise, determine the degree from time and intensity.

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

Source: *Even More Modern*, d20 Modern Core Rulebook PDF pp. 395–396, Radiation Exposure. *Fallout d20 Rules*, PDF pp. 46–47, Table 4-5. *D20 Future*, PDF pp. 81–82, Table 4-1. *d20 Apocalypse*, PDF pp. 14–15. Campaign rulings FUTURE-56 and APOCALYPSE-01.

### Where the radiation tables differ

[Core](core-player-web-enhancement-radiation.md) and [Fallout](fallout-player-combat.md#radiation) agree on every shared entry. In 2277, use those values and add the moderate source row and incubation times from [Future](future-player-environments.md#radiation-sickness).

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

For residual radiation from an original blast, use [Apocalypse](apocalypse-player-campaign-foundations.md) to choose an **area intensity**. A dash means no irradiation from this table. The GM can assign other local hazards.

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

Roll Fortitude when exposed. On failure, apply the listed Constitution damage after incubation. Then use the [daily disease saves](#poison-and-disease) rolling the listed damage on each failure. Damage cannot fall below zero. Further exposure only worsens existing sickness if the new degree is higher.

| Degree | Fortitude DC | Incubation | Constitution damage |
| --- | ---: | --- | --- |
| Mild | 12 | 1 day | 1d4−2 |
| Low | 15 | 4d6 hours | 1d6−2 |
| Moderate | 18 | 3d6 hours | 1d6−1 |
| High | 21 | 2d6 hours | 1d6 |
| Severe | 24 | 1d6 hours | 2d6 |

**Protection in 2277.** A powered suit with its matching helmet gives +5 on Fortitude saves against radiation and airborne pathogens. Each Rad-X dose adds +2 against radiation for one hour. Track each expiration separately and cap the Rad-X bonus at +10. A level 4 Glowing One’s Ignore Radiation protects against severe radiation damage too. Continue tracking exposure and buildup. The [prestige class](fallout-player-perks-classes.md) and the [trait](fallout-player-traits.md) have different effects.

**Treatment.** Treat Injury works as for disease. The books describe Radaway differently. *Fallout d20 Rules* gives about an hour of administration and leaves the amount treated unspecified. *Drugs in the Wasteland* removes all radiation damage and leaves mutations intact.

Source: *Even More Modern*, Core PDF pp. 395–396. *D20 Future*, PDF pp. 81–82, Table 4-2 and Treating Radiation Sickness. *Fallout d20 Rules*, PDF pp. 30, 46–47, 52–53 and 73–75. *Drugs in the Wasteland*, PDF p. 2. Campaign rulings FALLOUT-17, FALLOUT-23 and FALLOUT-29.

## Poison and disease

| Step | Poison | Disease |
| --- | --- | --- |
| On exposure | Fortitude against the poison DC. Failure causes the initial effect. | Fortitude against the disease DC. Failure starts incubation. |
| Next check | Usually one minute later, even if the first save succeeded. Failure causes the secondary effect. | Apply initial damage after incubation. Save daily thereafter. Each failure causes secondary damage. |
| Treat Injury with a medical kit | DC 15, attack action. Add caregiver ranks to the secondary save on success. | DC 15, 10 minutes. Add caregiver ranks to a save against disease effects after initial contamination on success. |
| Recovery | Follow the poison profile for lasting effects. | Two consecutive successful daily saves end ordinary disease. |

Specific profiles take precedence. In the [Core disease table](core-player-hazards.md), a starred secondary effect requires another save to avoid permanently draining one point of the marked ability instead of damaging it. Track drain separately from temporary damage.

**Fallout attacks.** A lesser rad scorpion sting has DC 18 and deals 1d6 Strength damage at each failed save. A greater one uses DC 26 and 1d8. A rat bite can instead cause filth fever, DC 12, with 1d3 days of incubation and 1d3 temporary damage each to Dexterity and Constitution. See [creature attacks](fallout-bestiary-player-effects.md).

Source: *d20 Modern Core Rulebook*, PDF pp. 75–76 and 215–216, Treat Injury, Poison and Table 7-11. *Fallout d20 Rules*, PDF pp. 85 and 88.

### Ordinary disease or Apocalypse supervirus

Use the profile selected for the encounter. For example, the two smallpox profiles differ throughout.

| Smallpox profile | Fortitude DC | Incubation | Effects |
| --- | ---: | --- | --- |
| Core | 15 | 2d4 days | Initially 1 Str and 1 Con, then 1d2 Str and 1d2 Con on failed daily saves |
| Apocalypse | 20 | 2d8 days | 1d3 Con damage per day for 4d4 days, then survivors recover. Carrier duration 2d6 days. |

[Apocalypse superviruses](apocalypse-player-hazards-mutations.md#virulence) can make a hero a carrier even on a successful initial save. For a profile with a carrier duration, apply that duration after incubation if the save succeeded by five or fewer. Recovery grants immunity to the original form.

**2277 Lassa Fever** uses DC 25, 2d10 days of incubation and no carrier duration. The hero is nauseated and loses 1d3 Strength to drain per failed daily save. At Strength 0 the hero cannot move and is effectively comatose. Each further failed daily save drains 1d3 Constitution.

Source: *d20 Modern Core Rulebook*, PDF p. 216, Table 7-11. *d20 Apocalypse*, PDF pp. 53–55, Virulence and supervirus profiles. Campaign ruling APOCALYPSE-09.

## Chem addiction and withdrawal

**2277.** Track each named chem separately, including combinations. Roll addiction once per eligible dose. Start the reuse clock with the dose that causes addiction. A new dose of that chem resets the clock. Missing the deadline triggers withdrawal for the listed duration, or until reuse or recovery if no duration is given. Track crashes separately even for nonaddictive chems.

| Check | 2277 | Fallout d20 Rules | Drugs in the Wasteland |
| --- | --- | --- | --- |
| Reuse | Use the chem’s own interval | Every 24 hours | Every 24 hours or weekly by entry |
| Resist when present, addicted / recovered | Will DC 25 / 20 | Will DC 30 / 25 | Will DC 25 / 20 |
| Cold turkey | Five successful daily Fortitude DC 30 saves | Daily DC 30 for one week | Daily DC 30 for five days |
| Buffout addiction | 20% | 25% | 20% |

**Recovery in 2277.** A failed save keeps progress. Reuse resets it. Before that day’s save, Treat Injury DC 20 lowers the Fortitude DC to 25 on success. Fixer suppresses withdrawal penalties for 24 hours while time continues to pass. Addictol immediately ends one chosen addiction and its withdrawal.

**Other differences.** Standard Mentats grants +1 to Charisma-related skills in Fallout and +1 Charisma in *Drugs*. In 2277 it gives a +2 enhancement bonus to Charisma. Roll 20% addiction for Mentats and 40% for Orange Mentats. See the [chem profiles](drugs.md) for individual intervals and [drug comparison](fallout-rules-conflicts.md) for Mutie and Voodoo variants.

Source: *Fallout d20 Rules*, PDF pp. 52–53. *Drugs in the Wasteland*, PDF pp. 1–2. Campaign rulings FALLOUT-01, FALLOUT-02 and DRUGS-02.

## Field treatment and healing

**Stabilize first.** An unaided dying hero rolls Fortitude DC 20 each round, losing 1 HP on failure. With a medical kit, a caregiver can stabilize the hero as an attack action with Treat Injury DC 15. Stabilization stops the loss without restoring HP. Reviving takes a separate DC 15 attack action with a first aid or medical kit. Stabilize an unconscious patient at −1 HP or lower before reviving them.

| Care | Recovery up to normal maximum |
| --- | --- |
| Treat Injury DC 15, medical kit, full-round action | 1d4 HP, one success per patient per day |
| Eight hours of sleep | Character level in HP and 1 point of temporary ability damage |
| Complete bed rest for 24 hours | Twice character level in HP and 2 points of temporary ability damage |
| Long-term care, medical kit, daily DC 15 and complete rest | 3 HP per character level or 3 points of temporary ability damage. Allow 30 minutes per patient, up to the caregiver’s ranks in patients. |

At 5th level, 2277 uses **10 HP** for complete bed rest. The Core example gives 7, but its twice-level rule gives 10. See [Treat Injury](core-skills-part-3.md#treat-injury) and [field treatment and evacuation](../fallout-ruleset.md#field-treatment-stabilization-and-evacuation).

### Healing items

| Item | 2277 and Drugs in the Wasteland | Fallout d20 Rules | Delayed effect in both books unless stated |
| --- | --- | --- | --- |
| Healing Powder | 1d8 HP | 1d8−1 HP | For one hour, −1 on attacks and skill checks in 2277 and Drugs, −1 on actions in Fallout |
| Super Stimpack | 2d8+2 HP | 2d8+1 HP | Lose 1d4−1 HP after one hour |
| Trauma Pack | 3d8+3 HP | 3d8+1 HP | Lose 2d4−1 HP after one hour |

**Herbal Master in 2277.** After successfully restoring HP with Treat Injury, a level 5 Shaman can spend one dose of Healing Powder for an extra 1d8 HP without the usual penalty. Each patient can benefit once per 24 hours.

Source: *d20 Modern Core Rulebook*, PDF pp. 75–76 and 142–143, Treat Injury and Healing. *Fallout d20 Rules*, PDF pp. 39 and 52–53. *Drugs in the Wasteland*, PDF pp. 1–2. Campaign rulings CORE-22, FALLOUT-01 and FALLOUT-32.
