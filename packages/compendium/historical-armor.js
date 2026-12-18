import past from '../../rules/converted/past-armor.json' with { type: 'json' }
import { customEquipment } from './custom-equipment.js'

// Past PDF p. 28. The table gives speed for a base of 30 ft only.
export const historicalArmor = past.records.find(row => row.id === 'past.table.armor').rows

export function historicalProfile(row, speedFeet) {
  const { armor, category, type, equipmentBonus, nonproficientBonus, maxDexBonus, armorPenalty,
    weightPounds, purchaseDC, restriction, year } = row
  return customEquipment({
    kind: 'armor', stockUnit: 'armor', name: armor, category, type, equipmentBonus,
    nonproficientBonus, maxDexBonus, armorPenalty, speedFeet, weightLb: weightPounds, dr: 0,
    description: 'Past p. 28 · Table 2-11 · ' + year + ' · Purchase DC ' + purchaseDC +
      (restriction ? ' · ' + restriction : '') + '. Check speed if the wearer’s base speed changes.',
  })
}
