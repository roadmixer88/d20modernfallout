// Core PDF pp. 83, 156–162, Table 5-13. Drive-By Attack exempts attacks only.
export const vehiclePenalties = { Stationary: 0, Alley: 0, Street: -1, Highway: -2, 'All-out': -4 }

export function vehicleAdjustments(character, attack = false) {
  const penalty = vehiclePenalties[character.combatChoices?.speed]
  if (!penalty) return []
  if (attack && character.feats?.some(row => row.name === 'Drive-By Attack')) return [['Drive-By Attack', 0]]
  return [['Vehicle speed', penalty]]
}
