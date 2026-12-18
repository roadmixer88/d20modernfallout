import source from '../../rules/converted/apocalypse-player-equipment-travel.json' with { type: 'json' }
import { models } from '../rules/apocalypse-load.js'

const rows = id => source.records.find(row => row.id === 'apocalypse.table.' + id).rows
export const ammunitionLots = [...rows('table-2-12-ammunition'),
  { ammunition: 'Crossbow bolts', quantity: 1 }, { ammunition: 'Shuriken', quantity: 1 }]

// Apocalypse pp. 25–26. Keep 2277 fire rates separate from printed table values.
export const wastelandWeapons = rows('table-2-11-postapocalyptic-weapons').flatMap(row => {
  const name = row.weapon.replace(/[¹²]/g, '')
  if (!Object.hasOwn(models, name)) return []
  const { damage, critical, damageType, rangeIncrementFeet, size, weightPounds, tradeUnits } = row
  return [{ tradeUnits, profile: { name, stockUnit: 'weapon', kind: 'firearm', weightLb: weightPounds,
    damage, critical, damageType, rangeIncrementFeet, size, proficiency: 'Personal Firearms Proficiency',
    rateOfFire: '1', magazineCapacity: 1, magazineType: 'Internal',
    description: 'Apocalypse pp. 25–26 · ' + tradeUnits + ' TU' } }]
})
