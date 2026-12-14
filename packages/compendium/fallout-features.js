// Fallout d20 Rules, PDF pp. 23–45. An upgrade carries its earlier rules
// text forward. Repeated independent choices such as Weapon Focus remain.
export const falloutUpgrades = {
  paladin: { 10: [7] },
  scribe: { 7: [1], 10: [5] },
  overseer: { 8: [4], 10: [5] },
  'vault-security-officer': { 10: [7] },
  'glowing-one': { 4: [1], 7: [2] },
  commander: { 5: [2], 8: [1], 10: [2, 5] },
  'cult-of-tech': { 7: [4], 8: [5], 10: [4, 7] },
  warlord: { 5: [2], 7: [4], 8: [2, 5], 10: [4, 7] },
  'master-tech': { 4: [2], 7: [1], 10: [8] },
  'raider-ringleader': { 7: [4], 8: [5] },
  shaman: { 7: [4] },
  chieftain: { 7: [4], 8: [5] },
  'hunter-warrior': { 7: [4] },
}

// Fallout d20 Rules, PDF p. 23, Weapons Training.
export const trainingFeats = [
  'Brawl', 'Improved Brawl', 'Combat Martial Arts', 'Personal Firearms Proficiency',
  'Advanced Firearms Proficiency', 'Simple Weapons Proficiency',
]

// Available arrangements, expressed as follower levels.
export const followerLevels = {
  'vault-security-officer': { 8: 2 },
  commander: { 5: 2, 10: 5 },
  warlord: { 5: 2, 8: 5 },
  'raider-ringleader': { 7: 3 },
  chieftain: { 8: 3 },
}
