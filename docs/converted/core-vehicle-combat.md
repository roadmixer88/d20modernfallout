# Core vehicle movement and combat

Source: D20 Modern - Core Rulebook.pdf, PDF pages 157–164 (printed pages 156–163). Advanced Classes begins on PDF page 165.

## PDF page 157 / printed page 156

### Figure: Character Scale Fire Arcs

The left panel shows a diagonally facing car with distinct front, right, rear and left fire arcs. The right panel shows the same four arcs relative to a straight-facing car. See the diagram for squares at each arc boundary.

### Mounted fire arcs

A fixed mount fires forward, aft, right or left. A partial turret fires into three adjacent arcs, and a full turret fires into any direction. Equip using the arc in that vehicle’s description.

### Getting Started

Most vehicles take a move action to enter and another move action to start. Specific vehicle descriptions can provide an exception.

### Vehicle Initiative

Choose individual initiative or one initiative roll per vehicle using its initiative modifier. The first option works well when most occupants share a vehicle. The second allows the occupants of each vehicle to act together, particularly in separate vehicles.

### Vehicle Speed and Declaring Speed

At the start of the driver’s action, declare the speed category. It may remain unchanged or change by one category from last round. Stationary vehicles can begin at alley speed forward or in reverse. Most vehicles cannot exceed alley speed in reverse. Alley speed suits confined areas, street speed is up to about 35 mph, highway is about 35–80 mph, and all-out exceeds 80 mph.

**Table 5-13: Vehicle Speeds and Modifiers**

| speedCategory | characterMovementMin | characterMovementMax | characterTurnNumber | chaseMovementMin | chaseMovementMax | chaseTurnNumber | defenseModifier | checkRollModifier | rowFootnote |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Stationary | 0 | 0 | — | 0 | 0 | — | 0 | — | 3 |
| Alley speed | 1 | 20 | 1 | 1 | 2 | 1 | 0 | 0 | — |
| Street speed | 21 | 50 | 2 | 3 | 5 | 1 | 1 | -1 | — |
| Highway speed | 51 | 150 | 4 | 6 | 15 | 2 | 2 | -2 | — |
| All-out | 151 | — | 8 | 16 | — | 2 | 4 | -4 | — |

1. Movement is the number of squares the vehicle can move at that speed. All-out is 151+ at character scale or 16+ at chase scale.

2. Turn number is the number of squares the vehicle must move at that speed before turning.

3. A stationary vehicle cannot move or maneuver.

## PDF page 158 / printed page 157

### Figure: Chase Scale Fire Arcs

The diagonally facing car and the straight-facing car each show front, rear, left and right arcs relative to the vehicle’s facing. The wider grid squares represent chase-scale distances. Consult the panels for precise arc boundaries.

### Moving and the Effects of Speed

Use a number of squares within the category and at or below the vehicle’s top speed. Vehicles cannot double move, run, or otherwise extend movement except by changing speed category. Count diagonals like character movement, with every second diagonal costing two squares. Move in the facing direction or opposite if reversing. At street speed or faster, apply the Defense bonus and apply the check/roll penalty to onboard skills and attacks, including Drive.

### Driving a Vehicle

Driving is one move action. Simple maneuvers during movement are free actions, consume movement as specified, have no skill check, and can be repeated. A stunt requires a Drive check. The driver can perform one stunt as part of moving and can also use the attack action for a second stunt.

## PDF page 159 / printed page 158

### 45-Degree Turn

Move forward at least the vehicle’s turn number, then spend one square of movement to turn 45 degrees.

### Ram

At character scale, move into the target square and resolve a collision. At chase scale, sharing a square does not itself collide. Declare ram as a simple maneuver and resolve a collision. The chase-scale target driver may roll Reflex DC 15 to halve damage to both vehicles.

### Sideslip

Without changing facing, move one square forward and one square to either side at a cost of three squares of movement.

### Avoid Hazard

When entering a hazard square, roll Drive against the hazard DC to continue without collision. A structure filling the square cannot be avoided. A driver with no action available automatically fails. On a failed check, caltrops make a game attack, an oil slick requires Drive DC 15 to keep control, and an object collision uses the collision rules.

**Avoid Hazard difficulty**

| hazard | dc |
| --- | --- |
| Caltrops | 15 |
| Oil slick | 15 |
| Small object, tire or light debris | 5 |
| Medium-size object, crate | 10 |
| Large object, pile of wreckage | 15 |
| Structure filling the square | — |

### Bootleg Turn

Move straight at least the turn number ahead. On a successful Drive check, change facing by the intended amount and end movement stationary. On failure, turn only 45 degrees and make a control check at the attempted stunt DC.

### Figure: Example of Vehicle Movement

The numbered diagram charges 4 squares forward, 3 for a sideslip, 5 forward, 1 for a 45-degree turn, 6 for 4 diagonals, and 3 for the final sideslip. Total movement cost is 22 squares.

## PDF page 160 / printed page 159

**Bootleg Turn difficulty**

| facingChangeDegrees | dc |
| --- | --- |
| 45 | 5 |
| 90 | 10 |
| 135 | 15 |
| 180 | 20 |

### Dash

Drive DC 15 to increase speed category by one in addition to the change already made at the start of the action. Count movement already spent toward the new category maximum. Failure leaves the speed unchanged.

### Hard Brake

Drive DC 15 to drop speed by up to two categories in addition to the start-of-action change. End movement as soon as it reaches the new category minimum, or immediately if that distance has already been covered. Failure leaves speed unchanged and requires Drive DC 15 to retain control.

### Hard Turn

Drive DC 15 to use the 45-degree maneuver after moving at least half of the turn number, rounded down, without losing speed. Failure uses the full turn-number requirement and prompts another Drive DC 15 to retain control.

### Jump

Move straight for the turn number before attempting a gap. If remaining movement is insufficient, finish at the start of the next turn. Use the gap-width DC plus the speed-category modifier. Failure causes a collision with the gap or its far side. Treat depth 1–3 feet as a Medium-size object, 4–10 feet as Huge, and 11 or more feet as Colossal. The shallow far side may be avoidable as a hazard. Deep gaps may have walls too steep to leave. Water halves ground collision damage, but deep water or a soft bottom can immobilize the vehicle.

**Jump gap width**

| minimumFeet | maximumFeet | example | dc |
| --- | --- | --- | --- |
| 1 | 3 | Ditch | 15 |
| 4 | 8 | Culvert | 20 |
| 8 | 15 | Creek or small ravine | 25 |
| 16 | 25 | Narrow road or small pond | 35 |
| 26 | 40 | Wide road or small river | 45 |

The source prints 8 feet in both the culvert and creek bands. No rule resolves that boundary in this table.

**Jump speed modifier**

| speedCategory | dcModifier |
| --- | --- |
| Alley | 10 |
| Street | 5 |
| Highway | 0 |
| All-out | -5 |

### Sideswipe

At character scale, travel side by side in the same direction and spend one square. At chase scale, be in the same square and travel in the same direction, with no movement cost. Roll Drive DC 15 plus relative size and speed modifiers. Both vehicles take collision damage at ×¼, whether the check succeeds or fails. The target driver may roll Reflex DC 15 to halve damage to both. Only on a successful sideswipe does the target driver need Drive DC 15 to retain control at the start of their next action. A target one category smaller and two categories different in speed yields +1 DC.

**Sideswipe DC modifiers**

| targetCondition | dcAdjustmentPerCategory |
| --- | --- |
| Larger | -5 |
| Smaller | 5 |
| Absolute speed category difference | -2 |

## PDF page 161 / printed page 160

### Sidebar: Driver Options

Choose a speed category first. Optionally use the attack action before moving, which limits movement to one stunt. Then move within the category, paying for simple maneuvers. Attempt one stunt as part of movement, or two if using the attack action for the second. If the attack action has not been spent, it may follow movement.

### Collisions and Ramming

Choose damage dice by highest speed and the number of dice by smallest object or creature. Multiply by collision direction, treating the rear as the front for a reversing vehicle. Apply the resulting damage to both collision participants. A moving vehicle or creature struck can generally make Reflex DC 15 for half. Both vehicles slow by two categories. The colliding vehicle either stops if it already met its new minimum movement, or pushes the other participant aside if possible and continues to that minimum. The responsible driver rolls Drive DC 15 immediately. The other driver rolls the same check at the start of the next action. Failure loses control.

**Table 5-14: Collision Damage by highest speed**

| highestSpeed | damageDieType |
| --- | --- |
| Alley | 2 |
| Street | 4 |
| Highway | 8 |
| All-out | 12 |

**Table 5-14: Collision Damage by smallest size**

| smallestSize | numberOfDice |
| --- | --- |
| Colossal | 20 |
| Gargantuan | 16 |
| Huge | 12 |
| Large | 8 |
| Medium-size | 4 |
| Small | 2 |
| Tiny | 1 |
| Smaller than Tiny | 0 |

**Table 5-15: Collision Direction**

| targetAndDirection | multiplier |
| --- | --- |
| Stationary object | 1 |
| Moving vehicle, head-on or 45 degrees from head-on | 2 |
| Moving vehicle, perpendicular | 1 |
| Moving vehicle, rear or 45 degrees from rear | 0.5 |
| Sideswipe | 0.25 |

### Damage to Vehicle Occupants

Base occupant damage is a percentage of collision damage to the vehicle, according to their cover. Each occupant rolls Reflex DC 15 for half damage.

**Cover and occupant collision damage**

| cover | vehicleDamageMultiplier |
| --- | --- |
| None | 1 |
| One-quarter | 0.5 |
| One-half | 0.25 |
| Three-quarters or more | 0 |

## PDF page 162 / printed page 161

### Losing Control, Spin and Roll

A failed Drive control check causes a spin. Failure by 10 or more instead rolls the vehicle. Use speed modifiers on control checks. An uncontrolled vehicle that strikes an obstacle collides. A spin or roll continues straight for the turn number in squares at character scale, or one square at chase scale, then stops. Spin reorients according to 1d8. Roll reorients perpendicular, randomly left or right. A roll deals 2d6 × turn number to the vehicle and 2d4 × turn number to each occupant, Reflex DC 15 half.

### Hide and Seek

Use normal Hide rules and size modifiers in heavy traffic, gaining +8 for blending with other vehicles. The GM may disallow or penalize the check in lighter traffic. Before turning, opposed Bluff against the pursuer’s Sense Motive gives the pursuer −5 on any Drive check to follow if Bluff wins. A turn requiring no check is unaffected.

### Fighting from Vehicles

Use the usual two moves, one move and one attack, or one full-round action plus permitted free actions. Changing positions is usually a move action, but a short unobstructed move can count as a 5-foot step. Occupants may use personal weapons, and drivers and gunners can use mounts controlled from their seats. The driver ordinarily spends a move action driving. A full-round action must normally be split into its start and complete actions over two turns for the driver.

*Illustration caption: Fighting from a vehicle sometimes provides that extra edge for victory.*

## PDF page 163 / printed page 162

### Crew Quality

Use a crew’s check modifier for vehicle operation skills such as Drive and Repair. Use its attack bonus for crew attacks. Table 5-17 supplies typical crew, initiative and maneuver totals for the listed vehicles. Specific NPC statistics can replace these generic values.

**Table 5-16: Vehicle Crew Quality**

| crewQuality | checkModifier | attackBonus |
| --- | --- | --- |
| Untrained | -4 | −2 |
| Normal | 2 | +0 |
| Skilled | 4 | +2 |
| Expert | 8 | +4 |
| Ace | 12 | +8/+3 |

**Table 5-17: Crewed Vehicles**

| category | name | crewSize | crewQuality | crewCheckModifier | initiative | maneuver |
| --- | --- | --- | --- | --- | --- | --- |
| Civilian aircraft | Bell Jet Ranger | 2 | Skilled | 4 | 0 | 0 |
| Civilian aircraft | Bell Model 212 | 2 | Skilled | 4 | 0 | 0 |
| Civilian aircraft | Cessna 172 Skyhawk | 1 | Normal | 2 | -2 | -2 |
| Civilian aircraft | Learjet Model 45 | 2 | Skilled | 4 | 0 | 0 |
| Civilian cars | Acura 3.2 TL | 1 | Normal | 2 | 0 | 1 |
| Civilian cars | Aston-Martin Vanquish | 1 | Normal | 2 | 0 | 2 |
| Civilian cars | BMW M3 | 1 | Normal | 2 | 0 | 3 |
| Civilian cars | Chevrolet Cavalier | 1 | Normal | 2 | 1 | 1 |
| Civilian cars | Chevrolet Corvette | 1 | Normal | 2 | 0 | 2 |
| Civilian cars | Dodge Neon | 1 | Normal | 2 | 1 | 1 |
| Civilian cars | Ford Crown Victoria | 1 | Normal | 2 | 0 | 1 |
| Civilian cars | Jaguar XJS | 1 | Normal | 2 | 0 | 1 |
| Civilian cars | Lamborghini Diablo | 1 | Normal | 2 | 0 | 3 |
| Civilian cars | Mercedes E55 AMG | 1 | Normal | 2 | 0 | 2 |
| Civilian cars | Volkswagen Jetta | 1 | Normal | 2 | 0 | 2 |
| Civilian motorcycles | Ducati 998R | 1 | Normal | 2 | 2 | 5 |
| Civilian motorcycles | Harley Davidson FLSTF | 1 | Normal | 2 | 1 | 3 |
| Civilian motorcycles | Yamaha YZ250F | 1 | Normal | 2 | 2 | 4 |
| Civilian trucks | AM General Hummer | 1 | Normal | 2 | 0 | 0 |
| Civilian trucks | Chevrolet Suburban | 1 | Normal | 2 | 0 | 0 |
| Civilian trucks | Dodge Caravan | 1 | Normal | 2 | 0 | 0 |
| Civilian trucks | Ford Escape XLT | 1 | Normal | 2 | 0 | 0 |
| Civilian trucks | Ford F-150 XL | 1 | Normal | 2 | 0 | 0 |
| Civilian trucks | Toyota Tacoma Xtracab | 1 | Normal | 2 | 0 | 0 |
| Civilian water vehicles | Bayliner 1802 Capri | 1 | Normal | 2 | 0 | 0 |
| Civilian water vehicles | Fairline Targa 30 | 1 | Normal | 2 | -2 | -2 |
| Civilian water vehicles | Sea-Doo XP | 1 | Normal | 2 | 1 | 3 |
| Other vehicles | Armored truck | 2 | Skilled | 4 | 2 | 2 |
| Other vehicles | Honda TRX400FW | 1 | Normal | 2 | 1 | 3 |
| Other vehicles | Limousine | 1 | Skilled | 4 | 0 | 0 |
| Other vehicles | Moving truck | 1 | Normal | 2 | -2 | -2 |
| Other vehicles | NABI Model 40LFW | 1 | Skilled | 4 | 0 | 0 |
| Military vehicles | BMP-2 | 3 | Skilled | 4 | 2 | 2 |
| Military vehicles | M1A2 Abrams | 4 | Skilled | 4 | 0 | 0 |
| Military vehicles | M2A2 Bradley | 3 | Skilled | 4 | 0 | 0 |
| Military vehicles | M113A1 Gavin | 2 | Skilled | 4 | 2 | 2 |
| Military vehicles | UH-60 Black Hawk | 2 | Skilled | 4 | 0 | 0 |

### Attack Options

Fire a mounted weapon as an attack action using the driver’s or gunner’s ranged attack modifier. Drivers with 5 Drive ranks gain +2 synergy while driving and using mounted weapons. Applicable fire-control systems grant their equipment bonus. The driver generally cannot take a full attack because driving consumes a move. Gunners can use one or more controlled weapons for full attacks, and passengers can use their own weapons.

### Driving Defensively

The vehicle gains +2 dodge Defense and occupants take −4 on attacks until the driver’s next turn.

### Vehicle Total Defense

The vehicle gains +4 dodge Defense, the driver cannot attack, and gunners and passengers take −8 on attacks. Lasts until the driver’s next round of actions.

## PDF page 164 / printed page 163

### Targeting Occupants and Cover

Attacks against a vehicle use its Defense adjusted by speed. Attacks against a specific occupant use that occupant’s Defense plus applicable speed and cover bonuses. Objects or other vehicles between attacker and target can provide cover even when firing from a vehicle.

### Damaging Vehicles and Repairing Damage

Subtract hardness from damage. A vehicle at 0 HP is disabled and ceases functioning. If moving, it loses a speed category each round until stopped and can attempt only the simple 45-degree turn. Destruction occurs when the vehicle has lost twice its full normal HP, equivalent to current HP at negative maximum. A destroyed vehicle cannot be repaired. Treat vehicles as objects against energy attacks. A disabling hit dealing at least half maximum HP triggers an explosion after 1d6 rounds, dealing 10d6 inside (Reflex DC 20 half) and half that damage within 30 feet outside (Reflex DC 15 half). Each hour of repair uses a suitable facility and a mechanical tool kit. Without the kit, apply −4. Repair DC 20 restores 2d6 HP on success. Repeat until repaired.

### Sidebar: Taking out the Tires

A normal tire has 2 HP. Puncture-resistant tires on some heavy wheeled vehicles have hardness 3 and 5 HP. Tire damage counts toward vehicle HP. A tire goes flat at 0 HP and imposes −4 Drive. On a vehicle with four or fewer tires, each occasion on which tires go flat calls for Drive DC 15 to retain control. More than half the tires destroyed limits speed to street. Tire Defense is 10 before speed and cover. Front or rear approaches normally provide three-quarters cover to the tire. Caltrops only attack tires on a failed avoid-hazard check. A spike strip cannot be avoided once crossed and deals 2 damage to each tire that touches it.

### Sidebar: Windows and Windshields

Typical windows have hardness 3 and 2 HP. Damage counts toward vehicle HP. Speed modifies front and rear window Defense 10 and side-window Defense 12. For a successful attack through a closed intact window at an occupant, apply damage to the glass first and pass surplus to the target after the glass breaks. A miss damages neither. An open or destroyed window does not absorb damage. In the 9-damage example, glass absorbs 5 (3 hardness and 2 HP) and the occupant takes 4.

## Source notes

The nine-foot boundary in the jump table is clear, but the printed eight-foot width belongs to two rows. Both rows are preserved. The speed table explicitly includes open-ended all-out bands. The blank stationary check modifier is preserved rather than converted to zero. The collision text uses the printed rules for both the general target save and the chase-scale ram exception.
