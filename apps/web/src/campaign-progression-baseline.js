// Frozen numeric snapshot of the published catalog at 490a0a5. No independent PDF validation is implied.
// Each class level holds cumulative BAB, Fortitude, Reflex, Will, Defense and Reputation, in that order.
// Check a changed cell against its cited table and campaign rulings before editing this fixture.
export const classTables = [
  // D20 Modern - Core Rulebook.pdf pp. 21, 22
  { name: "Strong", id: "core.class.strong-hero", hitDie: "1d8", rows: [
    [1, 1, 0, 0, 1, 0], [2, 2, 0, 0, 2, 0], [3, 2, 1, 1, 2, 0], [4, 2, 1, 1, 3, 0], [5, 3, 1, 1, 3, 1],
    [6, 3, 2, 2, 3, 1], [7, 4, 2, 2, 4, 1], [8, 4, 2, 2, 4, 1], [9, 4, 3, 3, 5, 2], [10, 5, 3, 3, 5, 2],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 22, 23, 24
  { name: "Fast", id: "core.class.fast-hero", hitDie: "1d8", rows: [
    [0, 0, 1, 0, 3, 0], [1, 0, 2, 0, 4, 0], [2, 1, 2, 1, 4, 1], [3, 1, 2, 1, 5, 1], [3, 1, 3, 1, 5, 1],
    [4, 2, 3, 2, 6, 2], [5, 2, 4, 2, 6, 2], [6, 2, 4, 2, 7, 2], [6, 3, 4, 3, 7, 3], [7, 3, 5, 3, 8, 3],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 24, 25, 26
  { name: "Tough", id: "core.class.tough-hero", hitDie: "1d10", rows: [
    [0, 1, 0, 0, 1, 0], [1, 2, 0, 0, 2, 0], [2, 2, 1, 1, 2, 1], [3, 2, 1, 1, 3, 1], [3, 3, 1, 1, 3, 1],
    [4, 3, 2, 2, 3, 2], [5, 4, 2, 2, 4, 2], [6, 4, 2, 2, 4, 2], [6, 4, 3, 3, 5, 3], [7, 5, 3, 3, 5, 3],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 26, 27, 28
  { name: "Smart", id: "core.class.smart-hero", hitDie: "1d6", rows: [
    [0, 0, 0, 1, 0, 1], [1, 0, 0, 2, 1, 1], [1, 1, 1, 2, 1, 1], [2, 1, 1, 2, 1, 2], [2, 1, 1, 3, 2, 2],
    [3, 2, 2, 3, 2, 2], [3, 2, 2, 4, 2, 3], [4, 2, 2, 4, 3, 3], [4, 3, 3, 4, 3, 3], [5, 3, 3, 5, 3, 4],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 28, 29, 30
  { name: "Dedicated", id: "core.class.dedicated-hero", hitDie: "1d6", rows: [
    [0, 1, 0, 1, 1, 1], [1, 2, 0, 2, 2, 1], [2, 2, 1, 2, 2, 1], [3, 2, 1, 2, 3, 2], [3, 3, 1, 3, 3, 2],
    [4, 3, 2, 3, 3, 2], [5, 4, 2, 4, 4, 3], [6, 4, 2, 4, 4, 3], [6, 4, 3, 4, 5, 3], [7, 5, 3, 5, 5, 4],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 30, 31, 32
  { name: "Charismatic", id: "core.class.charismatic-hero", hitDie: "1d6", rows: [
    [0, 1, 1, 0, 0, 2], [1, 2, 2, 0, 1, 2], [1, 2, 2, 1, 1, 2], [2, 2, 2, 1, 1, 3], [2, 3, 3, 1, 2, 3],
    [3, 3, 3, 2, 2, 3], [3, 4, 4, 2, 2, 4], [4, 4, 4, 2, 3, 4], [4, 4, 4, 3, 3, 4], [5, 5, 5, 3, 3, 5],
  ] },
  // D20 Modern - Past.pdf pp. 35, 36
  { name: "Expedition Explorer", id: "past.class.explorer", hitDie: "1d8", rows: [
    [0, 2, 2, 0, 1, 2], [1, 3, 3, 0, 2, 2], [2, 3, 3, 1, 2, 2], [3, 4, 4, 1, 3, 3], [3, 4, 4, 1, 4, 3],
    [4, 5, 5, 2, 4, 3], [5, 5, 5, 2, 5, 4], [6, 6, 6, 2, 6, 4], [6, 6, 6, 3, 6, 4], [7, 7, 7, 3, 7, 5],
  ] },
  // D20 Future.pdf pp. 24, 25, 26
  { name: "Ruins Explorer", id: "future.class.explorer", hitDie: "1d8", rows: [
    [0, 1, 1, 1, 1, 0], [1, 2, 2, 2, 1, 0], [2, 2, 2, 2, 2, 1], [3, 2, 2, 2, 2, 1], [3, 3, 3, 3, 3, 1],
    [4, 3, 3, 3, 3, 2], [5, 4, 4, 4, 4, 2], [6, 4, 4, 4, 4, 2], [6, 4, 4, 4, 5, 3], [7, 5, 5, 5, 5, 3],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 166, 167
  { name: "Soldier", id: "core.class.soldier", hitDie: "1d10", rows: [
    [0, 1, 1, 0, 1, 0], [1, 2, 2, 0, 1, 0], [2, 2, 2, 1, 2, 0], [3, 2, 2, 1, 2, 0], [3, 3, 3, 1, 3, 1],
    [4, 3, 3, 2, 3, 1], [5, 4, 4, 2, 4, 1], [6, 4, 4, 2, 4, 1], [6, 4, 4, 3, 5, 2], [7, 5, 5, 3, 5, 2],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 167, 168, 169
  { name: "Martial Artist", id: "core.class.martial-artist", hitDie: "1d8", rows: [
    [1, 0, 2, 0, 1, 0], [2, 0, 3, 0, 2, 0], [3, 1, 3, 1, 2, 0], [4, 1, 4, 1, 3, 0], [5, 1, 4, 1, 4, 1],
    [6, 2, 5, 2, 4, 1], [7, 2, 5, 2, 5, 1], [8, 2, 6, 2, 6, 1], [9, 3, 6, 3, 6, 2], [10, 3, 7, 3, 7, 2],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 169, 170
  { name: "Gunslinger", id: "core.class.gunslinger", hitDie: "1d10", rows: [
    [0, 0, 1, 1, 1, 0], [1, 0, 2, 2, 1, 0], [2, 1, 2, 2, 2, 1], [3, 1, 2, 2, 2, 1], [3, 1, 3, 3, 3, 1],
    [4, 2, 3, 3, 3, 2], [5, 2, 4, 4, 4, 2], [6, 2, 4, 4, 4, 2], [6, 3, 4, 4, 5, 3], [7, 3, 5, 5, 5, 3],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 171, 172
  { name: "Infiltrator", id: "core.class.infiltrator", hitDie: "1d8", rows: [
    [0, 0, 2, 0, 1, 1], [1, 0, 3, 0, 2, 1], [1, 1, 3, 1, 2, 1], [2, 1, 4, 1, 3, 2], [2, 1, 4, 1, 4, 2],
    [3, 2, 5, 2, 4, 2], [3, 2, 5, 2, 5, 3], [4, 2, 6, 2, 6, 3], [4, 3, 6, 3, 6, 3], [5, 3, 7, 3, 7, 4],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 172, 173, 174
  { name: "Daredevil", id: "core.class.daredevil", hitDie: "1d10", rows: [
    [0, 2, 0, 0, 1, 0], [1, 3, 0, 0, 2, 0], [1, 3, 1, 1, 2, 1], [2, 4, 1, 1, 3, 1], [2, 4, 1, 1, 4, 1],
    [3, 5, 2, 2, 4, 2], [3, 5, 2, 2, 5, 2], [4, 6, 2, 2, 6, 2], [4, 6, 3, 3, 6, 3], [5, 7, 3, 3, 7, 3],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 174, 175, 176
  { name: "Bodyguard", id: "core.class.bodyguard", hitDie: "1d12", rows: [
    [0, 1, 2, 0, 1, 0], [1, 2, 3, 0, 1, 0], [2, 2, 3, 1, 2, 1], [3, 2, 4, 1, 2, 1], [3, 3, 4, 1, 3, 1],
    [4, 3, 5, 2, 3, 2], [5, 4, 5, 2, 4, 2], [6, 4, 6, 2, 4, 2], [6, 4, 6, 3, 5, 3], [7, 5, 7, 3, 5, 3],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 176, 177, 178
  { name: "Field Scientist", id: "core.class.field-scientist", hitDie: "1d8", rows: [
    [0, 1, 1, 0, 0, 0], [1, 2, 2, 0, 1, 0], [1, 2, 2, 1, 1, 1], [2, 2, 2, 1, 1, 1], [2, 3, 3, 1, 2, 1],
    [3, 3, 3, 2, 2, 2], [3, 4, 4, 2, 2, 2], [4, 4, 4, 2, 3, 2], [4, 4, 4, 3, 3, 3], [5, 5, 5, 3, 3, 3],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 181, 182
  { name: "Field Medic", id: "core.class.field-medic", hitDie: "1d8", rows: [
    [0, 2, 0, 1, 1, 1], [1, 3, 0, 2, 1, 1], [1, 3, 1, 2, 2, 1], [2, 4, 1, 2, 2, 2], [2, 4, 1, 3, 3, 2],
    [3, 5, 2, 3, 3, 2], [3, 5, 2, 4, 4, 3], [4, 6, 2, 4, 4, 3], [4, 6, 3, 4, 5, 3], [5, 7, 3, 5, 5, 4],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 182, 183, 184
  { name: "Investigator", id: "core.class.investigator", hitDie: "1d6", rows: [
    [0, 0, 1, 1, 1, 1], [1, 0, 2, 2, 1, 1], [2, 1, 2, 2, 2, 1], [3, 1, 2, 2, 2, 2], [3, 1, 3, 3, 3, 2],
    [4, 2, 3, 3, 3, 2], [5, 2, 4, 4, 4, 3], [6, 2, 4, 4, 4, 3], [6, 3, 4, 4, 5, 3], [7, 3, 5, 5, 5, 4],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 184, 185, 186
  { name: "Personality", id: "core.class.personality", hitDie: "1d6", rows: [
    [0, 1, 1, 0, 0, 2], [1, 2, 2, 0, 1, 2], [1, 2, 2, 1, 1, 2], [2, 2, 2, 1, 1, 3], [2, 3, 3, 1, 2, 3],
    [3, 3, 3, 2, 2, 3], [3, 4, 4, 2, 2, 4], [4, 4, 4, 2, 3, 4], [4, 4, 4, 3, 3, 4], [5, 5, 5, 3, 3, 5],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 186, 187, 188
  { name: "Negotiator", id: "core.class.negotiator", hitDie: "1d8", rows: [
    [0, 1, 0, 2, 0, 1], [1, 2, 0, 3, 1, 1], [2, 2, 1, 3, 1, 1], [3, 2, 1, 4, 1, 2], [3, 3, 1, 4, 2, 2],
    [4, 3, 2, 5, 2, 2], [5, 4, 2, 5, 2, 3], [6, 4, 2, 6, 3, 3], [6, 4, 3, 6, 3, 3], [7, 5, 3, 7, 3, 4],
  ] },
  // D20 Modern - Core Rulebook.pdf pp. 178, 179, 180
  { name: "Techie", id: "core.class.techie", hitDie: "1d6", rows: [
    [0, 0, 0, 2, 1, 0], [1, 0, 0, 3, 1, 0], [1, 1, 1, 3, 2, 1], [2, 1, 1, 4, 2, 1], [2, 1, 1, 4, 3, 1],
    [3, 2, 2, 5, 3, 2], [3, 2, 2, 5, 4, 2], [4, 2, 2, 6, 4, 2], [4, 3, 3, 6, 5, 3], [5, 3, 3, 7, 5, 3],
  ] },
  // Fallout d20 Rules.pdf pp. 23
  { name: "Knight", id: "fallout.class.knight", hitDie: "1d8", rows: [
    [0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 0], [1, 2, 2, 2, 2, 0], [2, 2, 2, 2, 3, 1], [3, 3, 3, 3, 4, 1],
  ] },
  // Fallout d20 Rules.pdf pp. 24, 25
  { name: "Paladin", id: "fallout.class.paladin", hitDie: "1d10", rows: [
    [0, 1, 1, 0, 1, 0], [1, 2, 2, 0, 1, 0], [2, 2, 2, 1, 2, 0], [3, 2, 2, 1, 2, 0], [3, 3, 3, 1, 3, 1],
    [4, 3, 3, 2, 3, 1], [5, 4, 4, 2, 4, 1], [6, 4, 4, 2, 4, 1], [6, 4, 4, 3, 5, 2], [7, 5, 5, 3, 5, 2],
  ] },
  // Fallout d20 Rules.pdf pp. 25, 26
  { name: "Scribe", id: "fallout.class.scribe", hitDie: "1d6", rows: [
    [0, 0, 0, 2, 1, 0], [1, 1, 0, 3, 1, 0], [1, 1, 1, 3, 2, 1], [2, 1, 1, 4, 2, 1], [2, 1, 1, 4, 3, 1],
    [3, 2, 2, 5, 3, 2], [3, 2, 2, 5, 4, 2], [4, 2, 2, 6, 4, 2], [4, 3, 3, 6, 5, 3], [5, 3, 3, 7, 5, 3],
  ] },
  // Fallout d20 Rules.pdf pp. 27
  { name: "Overseer", id: "fallout.class.overseer", hitDie: "1d6", rows: [
    [0, 1, 1, 0, 0, 2], [1, 2, 2, 0, 1, 2], [1, 2, 2, 1, 1, 2], [2, 2, 2, 1, 1, 3], [2, 3, 3, 1, 2, 3],
    [3, 3, 3, 2, 2, 3], [3, 4, 4, 2, 2, 4], [4, 4, 4, 2, 3, 4], [4, 4, 4, 3, 3, 4], [5, 5, 5, 3, 3, 5],
  ] },
  // Fallout d20 Rules.pdf pp. 28
  { name: "Vault Security Officer", id: "fallout.class.vault-security-officer", hitDie: "1d8", rows: [
    [0, 0, 1, 1, 1, 1], [1, 0, 2, 2, 1, 1], [2, 1, 2, 2, 2, 1], [3, 1, 2, 2, 2, 2], [3, 1, 3, 3, 3, 2],
    [4, 2, 3, 3, 3, 2], [5, 2, 4, 4, 4, 3], [6, 2, 4, 4, 4, 3], [6, 3, 4, 4, 5, 3], [7, 3, 5, 5, 5, 4],
  ] },
  // Fallout d20 Rules.pdf pp. 29, 30
  { name: "Old Ass Ghoul", id: "fallout.class.old-ass-ghoul", hitDie: "1d8", rows: [
    [0, 1, 1, 0, 0, 2], [1, 2, 2, 0, 1, 2], [1, 2, 2, 1, 1, 2], [2, 2, 2, 1, 1, 3], [2, 3, 3, 1, 2, 3],
    [3, 3, 3, 2, 2, 3], [3, 4, 4, 2, 2, 4], [4, 4, 4, 2, 3, 4], [4, 4, 4, 3, 3, 4], [5, 5, 5, 3, 3, 5],
  ] },
  // Fallout d20 Rules.pdf pp. 30, 31
  { name: "Glowing One", id: "fallout.class.glowing-one", hitDie: "1d10", rows: [
    [0, 2, 1, 0, 1, 0], [1, 3, 2, 0, 1, 0], [2, 3, 2, 1, 2, 1], [3, 4, 2, 1, 2, 1], [3, 4, 3, 1, 3, 1],
    [4, 5, 3, 2, 3, 2], [5, 5, 4, 2, 4, 2], [6, 6, 4, 2, 4, 2], [6, 6, 4, 3, 5, 3], [7, 7, 5, 3, 5, 3],
  ] },
  // Fallout d20 Rules.pdf pp. 31, 32
  { name: "Scourge of the Wastes", id: "fallout.class.scourge-of-the-wastes", hitDie: "1d10", rows: [
    [0, 1, 1, 0, 1, 1], [1, 2, 2, 0, 1, 1], [2, 2, 2, 1, 2, 1], [3, 2, 2, 1, 2, 2], [3, 3, 3, 1, 3, 2],
    [4, 3, 3, 2, 3, 2], [5, 4, 4, 2, 4, 3], [6, 4, 4, 2, 4, 3], [6, 4, 4, 3, 5, 3], [7, 7, 5, 5, 5, 4],
  ] },
  // Fallout d20 Rules.pdf pp. 32, 33
  { name: "Commander", id: "fallout.class.commander", hitDie: "1d8", rows: [
    [0, 1, 2, 0, 0, 1], [1, 2, 3, 0, 1, 1], [2, 2, 3, 1, 1, 1], [3, 2, 4, 1, 2, 2], [3, 3, 4, 1, 2, 2],
    [4, 3, 5, 2, 2, 2], [5, 4, 5, 2, 2, 3], [6, 4, 6, 2, 3, 3], [6, 4, 6, 3, 3, 3], [7, 5, 7, 3, 3, 4],
  ] },
  // Fallout d20 Rules.pdf pp. 34, 35
  { name: "Cult of Tech", id: "fallout.class.cult-of-tech", hitDie: "1d6", rows: [
    [0, 0, 0, 2, 0, 1], [1, 0, 0, 3, 1, 1], [1, 1, 1, 3, 1, 1], [2, 1, 1, 4, 1, 2], [2, 1, 1, 4, 2, 2],
    [3, 2, 2, 5, 2, 2], [3, 2, 2, 5, 2, 3], [4, 2, 2, 6, 3, 3], [4, 3, 3, 6, 3, 3], [5, 3, 3, 7, 3, 4],
  ] },
  // Fallout d20 Rules.pdf pp. 35, 36
  { name: "Warlord", id: "fallout.class.warlord", hitDie: "1d8", rows: [
    [0, 1, 0, 2, 0, 1], [1, 2, 0, 3, 1, 1], [2, 2, 1, 3, 1, 1], [3, 2, 1, 4, 1, 2], [3, 3, 1, 4, 2, 2],
    [4, 3, 2, 5, 2, 2], [5, 4, 2, 5, 2, 3], [6, 4, 2, 6, 3, 3], [6, 4, 3, 6, 3, 3], [7, 5, 3, 7, 3, 4],
  ] },
  // Fallout d20 Rules.pdf pp. 36, 37
  { name: "Master Tech", id: "fallout.class.master-tech", hitDie: "1d6", rows: [
    [0, 0, 0, 2, 1, 0], [1, 0, 0, 3, 1, 0], [1, 1, 1, 3, 2, 1], [2, 1, 1, 4, 2, 1], [2, 1, 1, 4, 3, 1],
    [3, 2, 2, 5, 3, 2], [3, 2, 2, 5, 4, 2], [4, 2, 2, 6, 4, 2], [4, 3, 3, 6, 5, 3], [5, 3, 3, 7, 5, 3],
  ] },
  // Fallout d20 Rules.pdf pp. 37, 38
  { name: "Raider Ringleader", id: "fallout.class.raider-ringleader", hitDie: "1d10", rows: [
    [0, 1, 1, 0, 1, 1], [1, 2, 2, 0, 1, 1], [2, 2, 2, 1, 2, 1], [3, 2, 2, 1, 2, 2], [3, 3, 3, 1, 3, 2],
    [4, 3, 3, 2, 3, 2], [5, 4, 4, 2, 4, 3], [6, 4, 4, 2, 4, 3], [6, 4, 4, 3, 5, 3], [7, 5, 5, 3, 5, 4],
  ] },
  // Fallout d20 Rules.pdf pp. 38, 39
  { name: "Shaman", id: "fallout.class.shaman", hitDie: "1d6", rows: [
    [0, 1, 0, 2, 1, 1], [1, 2, 0, 3, 1, 1], [1, 2, 1, 3, 2, 1], [2, 2, 1, 4, 2, 2], [2, 3, 1, 4, 3, 2],
    [3, 3, 2, 5, 3, 2], [3, 4, 2, 5, 4, 3], [4, 4, 2, 6, 4, 3], [4, 4, 3, 6, 5, 3], [5, 5, 3, 7, 5, 4],
  ] },
  // Fallout d20 Rules.pdf pp. 39, 40
  { name: "Chieftain", id: "fallout.class.chieftain", hitDie: "1d8", rows: [
    [0, 1, 1, 0, 0, 2], [1, 2, 2, 0, 1, 2], [1, 2, 2, 1, 1, 2], [2, 2, 2, 1, 1, 3], [2, 3, 3, 1, 2, 3],
    [3, 3, 3, 2, 2, 3], [3, 4, 4, 2, 2, 4], [4, 4, 4, 2, 3, 4], [4, 4, 4, 3, 3, 4], [5, 5, 5, 3, 3, 5],
  ] },
  // Fallout d20 Rules.pdf pp. 40, 41, 42
  { name: "Hunter/Warrior", id: "fallout.class.hunter-warrior", hitDie: "1d10", rows: [
    [0, 1, 1, 0, 1, 0], [1, 2, 2, 0, 1, 0], [2, 2, 2, 1, 2, 0], [3, 2, 2, 1, 2, 0], [3, 3, 3, 1, 3, 1],
    [4, 3, 3, 2, 3, 1], [5, 4, 4, 2, 4, 1], [6, 4, 4, 2, 4, 1], [6, 4, 4, 3, 5, 2], [7, 5, 5, 3, 5, 2],
  ] },
  // Fallout d20 Rules.pdf pp. 42, 43
  { name: "Wanderer", id: "fallout.class.wanderer", hitDie: "1d8", rows: [
    [0, 1, 1, 0, 0, 1], [1, 2, 2, 0, 1, 1], [1, 2, 2, 1, 1, 1], [2, 2, 2, 1, 1, 2], [2, 3, 3, 1, 2, 2],
  ] },
  // Fallout d20 Rules.pdf pp. 43, 44
  { name: "Den Mother", id: "fallout.class.den-mother", hitDie: "1d10", rows: [
    [0, 0, 1, 1, 0, 1], [1, 1, 2, 1, 1, 2], [2, 2, 3, 3, 2, 2], [3, 3, 4, 4, 3, 3], [4, 4, 5, 5, 4, 4],
  ] },
  // Fallout d20 Rules.pdf pp. 44
  { name: "Alpha Male", id: "fallout.class.alpha-male", hitDie: "1d10", rows: [
    [1, 1, 1, 0, 1, 1], [2, 2, 2, 1, 2, 1], [3, 3, 3, 2, 3, 2], [4, 4, 4, 3, 4, 2], [5, 5, 5, 4, 5, 3],
  ] },
  // Fallout d20 Rules.pdf pp. 45
  { name: "Enclave Enhanced Deathclaw", id: "fallout.class.enclave-enhanced-deathclaw", hitDie: "1d10", rows: [
    [2, 2, 1, 0, 2, 1], [3, 3, 2, 1, 3, 1], [4, 4, 3, 2, 4, 2], [5, 5, 4, 3, 5, 2], [6, 6, 5, 4, 6, 3],
  ] },
  // Fallout d20 Rules.pdf pp. 43
  { name: "Peacekeeper", id: "fallout.class.peacekeeper", hitDie: "1d8", rows: [
    [0, 0, 1, 1, 1, 1], [1, 0, 2, 2, 1, 1], [2, 1, 2, 2, 2, 1], [3, 1, 2, 2, 2, 2], [3, 1, 3, 3, 3, 2],
    [4, 2, 3, 3, 3, 2], [5, 2, 4, 4, 4, 3], [6, 2, 4, 4, 4, 3], [6, 3, 4, 4, 5, 3], [7, 3, 5, 5, 5, 4],
  ] },
  // d20_Apocalypse.pdf pp. 60, 61, 62
  { name: "Road Warrior", id: "apocalypse.class.road-warrior", hitDie: "1d8", rows: [
    [0, 1, 1, 0, 1, 0], [1, 2, 2, 0, 1, 0], [2, 2, 2, 1, 2, 0], [3, 2, 2, 1, 2, 0], [3, 3, 3, 1, 3, 1],
    [4, 3, 3, 2, 3, 1], [5, 4, 4, 2, 4, 1], [6, 4, 4, 2, 4, 1], [6, 4, 4, 3, 5, 2], [7, 5, 5, 3, 5, 2],
  ] },
  // d20_Apocalypse.pdf pp. 62, 63
  { name: "Salvager", id: "apocalypse.class.salvager", hitDie: "1d6", rows: [
    [0, 0, 0, 2, 1, 0], [1, 0, 0, 3, 1, 0], [2, 1, 1, 3, 2, 1], [3, 1, 1, 4, 2, 1], [3, 1, 1, 4, 3, 1],
    [4, 2, 2, 5, 3, 2], [5, 2, 2, 5, 4, 2], [6, 2, 2, 6, 4, 2], [6, 3, 3, 6, 5, 3], [7, 3, 3, 7, 5, 3],
  ] },
  // d20_Apocalypse.pdf pp. 84, 85
  { name: "Lawbringer", id: "apocalypse.class.lawbringer", hitDie: "1d8", rows: [
    [1, 0, 2, 0, 1, 1], [2, 0, 3, 0, 1, 1], [3, 1, 3, 1, 2, 1], [4, 1, 4, 1, 2, 2], [5, 1, 4, 1, 3, 2],
  ] },
  // d20_Apocalypse.pdf pp. 95, 96
  { name: "Evolutionary", id: "apocalypse.class.evolutionary", hitDie: "1d10", rows: [
    [0, 1, 1, 0, 0, 0], [1, 2, 2, 0, 1, 0], [2, 2, 2, 1, 1, 1], [3, 2, 2, 1, 1, 1], [3, 3, 3, 1, 2, 1],
    [4, 3, 3, 2, 2, 2], [5, 4, 4, 2, 2, 2], [6, 4, 4, 2, 3, 2], [6, 4, 4, 3, 3, 3], [7, 5, 5, 3, 3, 3],
  ] },
  // D20 Future.pdf pp. 17, 18
  { name: "Ambassador", id: "future.class.ambassador", hitDie: "1d6", rows: [
    [0, 0, 0, 2, 1, 1], [1, 0, 0, 3, 1, 1], [2, 1, 1, 3, 2, 1], [3, 1, 1, 4, 2, 2], [3, 1, 1, 4, 3, 2],
    [4, 2, 2, 5, 3, 2], [5, 2, 2, 5, 4, 3], [6, 2, 2, 6, 4, 3], [6, 3, 3, 6, 5, 3], [7, 3, 3, 7, 5, 4],
  ] },
  // D20 Future.pdf pp. 20, 21
  { name: "Dreadnought", id: "future.class.dreadnought", hitDie: "1d12", rows: [
    [0, 2, 0, 1, 0, 0], [1, 3, 0, 2, 1, 0], [2, 3, 1, 2, 1, 0], [3, 4, 1, 2, 1, 1], [3, 4, 1, 3, 2, 1],
    [4, 5, 2, 3, 2, 1], [5, 5, 2, 4, 2, 2], [6, 6, 2, 4, 3, 2], [6, 6, 3, 4, 3, 2], [7, 7, 3, 5, 3, 3],
  ] },
  // D20 Future.pdf pp. 21, 22, 23, 24
  { name: "Engineer", id: "future.class.engineer", hitDie: "1d6", rows: [
    [0, 1, 1, 0, 0, 0], [1, 2, 2, 0, 1, 0], [2, 2, 2, 1, 1, 1], [3, 2, 2, 1, 1, 1], [3, 3, 3, 1, 2, 1],
    [4, 3, 3, 2, 2, 2], [5, 4, 4, 2, 2, 2], [6, 4, 4, 2, 3, 2], [6, 4, 4, 3, 3, 3], [7, 5, 5, 3, 3, 3],
  ] },
  // D20 Future.pdf pp. 26, 27
  { name: "Field Officer", id: "future.class.field-officer", hitDie: "1d8", rows: [
    [1, 0, 0, 2, 1, 1], [2, 0, 0, 3, 1, 1], [3, 1, 1, 3, 2, 1], [4, 1, 1, 4, 2, 2], [5, 1, 1, 4, 3, 2],
    [6, 2, 2, 5, 3, 2], [7, 2, 2, 5, 4, 3], [8, 2, 2, 6, 4, 3], [9, 3, 3, 6, 5, 3], [10, 3, 3, 7, 5, 4],
  ] },
  // D20 Future.pdf pp. 30, 31
  { name: "Swindler", id: "future.class.swindler", hitDie: "1d6", rows: [
    [0, 0, 1, 2, 0, 0], [1, 0, 2, 3, 1, 0], [2, 1, 2, 3, 1, 1], [3, 1, 2, 4, 1, 1], [3, 1, 3, 4, 2, 1],
    [4, 2, 3, 5, 2, 2], [5, 2, 4, 5, 2, 2], [6, 2, 4, 6, 3, 2], [6, 3, 4, 6, 3, 3], [7, 3, 5, 7, 3, 3],
  ] },
  // D20 Future.pdf pp. 32, 33
  { name: "Technosavant", id: "future.class.technosavant", hitDie: "1d6", rows: [
    [0, 0, 1, 1, 1, 0], [1, 0, 2, 2, 1, 0], [2, 1, 2, 2, 2, 0], [3, 1, 2, 2, 2, 1], [3, 1, 3, 3, 3, 1],
    [4, 2, 3, 3, 3, 1], [5, 2, 4, 4, 4, 2], [6, 2, 4, 4, 4, 2], [6, 3, 4, 4, 5, 2], [7, 3, 5, 5, 5, 3],
  ] },
  // D20 Future.pdf pp. 33, 34, 35
  { name: "Tracer", id: "future.class.tracer", hitDie: "1d8", rows: [
    [1, 0, 2, 0, 1, 0], [2, 0, 3, 0, 2, 1], [3, 1, 3, 1, 2, 1], [4, 1, 4, 1, 2, 1], [5, 1, 4, 1, 3, 2],
    [6, 2, 5, 2, 3, 2], [7, 2, 5, 2, 4, 2], [8, 2, 6, 2, 4, 3], [9, 3, 6, 3, 4, 3], [10, 3, 7, 3, 5, 3],
  ] },
]
