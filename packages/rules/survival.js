import { getAbilityCheck } from './ability-check.js'
import { featCount } from './passives.js'

// Core PDF pp. 83, 214. Count checks separately from the initial grace period.
export function resourceCheck(character, armor, food, prior) {
  const con = getAbilityCheck(character, 'CON', armor).effectiveScore
  const valid = Number.isSafeInteger(con) && con > 0
  const grace = food ? 3 : valid ? 24 + con : null
  const dc = Number.isSafeInteger(prior) && prior >= 0 && Number.isSafeInteger(10 + prior) ? 10 + prior : null
  return { grace, dc, endurance: featCount(character, 'Endurance') > 0 }
}

export function fireResult(burning, event) {
  if (event === 'water') return { burning: false, message: 'Enough water extinguishes the fire immediately.' }
  if (event === 'fail') return { burning: true, message: 'Apply 1d6 fire damage.' }
  return { burning: false, message: burning ? 'Fire extinguished.' : 'Ignition prevented.' }
}
