import { getAbilityCheck } from './ability-check.js'
// Past p. 35, PAST-01. Future's Ruins Explorer is a different class.
export function canTrailblaze(character) {
  return character.classes?.some(row => row.levels >= 2 &&
    (row.id ? row.id === 'past.class.explorer' : row.name === 'Expedition Explorer'))
}

export function trailblazing(hours, total, failed = false) {
  if (!Number.isFinite(hours) || hours <= 0 || !Number.isFinite(total)) return
  const reduction = failed || total < 15 ? 0 : total < 25 ? 25 : 50
  return { reduction, hours: hours * (1 - reduction / 100) }
}

// Apocalypse PDF pp. 56–63. These Survival tasks are distinct from the Explorer class feature.
export const foliageDC = { 'Thorns and briars': 25, 'Bushes and small trees': 20, 'Dense weeds': 15, 'Tall grass': 12 }

export function trailCheck(character, activeArmor, { task, vehicle, passed, blade, foliage, total }) {
  if (task === 'Cover tracks') {
    if (vehicle) return 'Unavailable in a vehicle.'
    if (!passed) return 'Move at half overland speed. Check once per mile on foot or mounted.'
    const wis = getAbilityCheck(character, 'WIS', activeArmor).modifier
    return wis == null ? 'Confirm Wisdom modifier.' : 'Add ' + (5 + wis) + ' to the DC to track you.'
  }
  if (!blade) return 'Hold a light slashing weapon in one hand.'
  if (total === '' || !Number.isSafeInteger(Number(total))) return 'Enter a whole Survival total.'
  return Number(total) >= foliageDC[foliage] ? 'Normal movement without foliage damage, including a double move.'
    : 'Use the usual half speed. Resolve any damage separately.'
}
