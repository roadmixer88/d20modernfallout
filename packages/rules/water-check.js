import { movementPlan } from './movement.js'
import { getAbilityCheck } from './ability-check.js'

// Core PDF pp. 75–76. The player supplies final check totals, including gear.
export const waterDC = { Calm: 10, Rough: 15, Stormy: 20, Hourly: 20 }
const fatigue = ['Fatigued', 'Exhausted', 'Unconscious and drowning immediately']

export function swimResult(character, armor, { water, full, prior, total }) {
  const { quarter, disabled } = movementPlan(character, armor)
  const dc = waterDC[water]
  if (total === '') return 'Enter a final Swim total.'
  const value = Number(total)
  if (!Number.isSafeInteger(value)) return 'Enter a whole number.'
  if (water === 'Hourly') return value >= dc ? 'No new fatigue.' : fatigue[prior]
  if (full && disabled) return 'Disabled. Choose a move action.'
  if (value < dc) return dc - value >= 5 ? 'No progress. Go underwater.' : 'No progress.'
  if (quarter == null) return 'Confirm speed and load before moving.'
  return 'Swim ' + quarter * (full ? 2 : 1) + ' ft.'
}

export function breathCheck(character, armor, rounds, extra, checks) {
  const con = getAbilityCheck(character, 'CON', armor).effectiveScore
  if (!Number.isSafeInteger(con) || con < 1) return 'Confirm Constitution with the GM.'
  const elapsed = Number(rounds), strenuous = Number(extra)
  if (rounds === '' || extra === '' || !Number.isSafeInteger(elapsed) || !Number.isSafeInteger(strenuous)
    || strenuous < 0 || strenuous > elapsed || !Number.isSafeInteger(elapsed + strenuous + 10))
    return 'Enter whole rounds. Strenuous rounds cannot exceed elapsed rounds.'
  const left = con - elapsed - strenuous
  if (left > 0) return 'Breath remaining · ' + left + (left === 1 ? ' round' : ' rounds')
  if (checks === '' || !Number.isSafeInteger(Number(checks)) || Number(checks) < 0 || !Number.isSafeInteger(Number(checks) + 10))
    return 'Enter prior successful checks.'
  return 'Next Constitution check DC ' + (10 + Number(checks))
}
