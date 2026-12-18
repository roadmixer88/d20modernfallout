import { featCount } from './passives.js'

// Core PDF pp. 66–67, 87. CORE-08 and CORE-14.
export const reachFeet = { Colossal: 128, Gargantuan: 64, Huge: 32, Large: 16, 'Medium-size': 8, Small: 4, Tiny: 2, Diminutive: 1, Fine: 0.5 }

export function jumpPreview(character, trained, { task, speed, feet, running, check, size, longBody, runBonus }) {
  const long = task === 'Long'
  const high = task === 'High'
  const reach = reachFeet[size] / (longBody ? 2 : 1)
  if (high && longBody && size === 'Fine') return 'Confirm reach below Fine with the GM.'
  if (!Number.isSafeInteger(speed) || speed <= 0) return 'Confirm a positive normal speed.'
  if (task !== 'Hop' && (!Number.isSafeInteger(feet) || feet < 1)) return 'Enter positive whole feet.'
  if (long && feet > speed) return 'Distance exceeds normal speed.'
  if (high && feet > 8) return 'Confirm heights beyond the table with the GM.'
  const start = running ? 1 : 2
  const dc = long ? (feet + 5) * start : high ? (feet * 4 + 2) * start : task === 'Hop' ? 10 : 15
  const run = long && featCount(character, 'Run') ? runBonus : 0
  if (run == null) return 'Confirm the Run competence bonus with the GM.'
  const speedBonus = Math.trunc((speed - 30) / 10) * (speed < 30 ? 6 : 4)
  let message = 'DC ' + dc + ' · Speed adjustment ' + speedBonus + (run ? ' · Run +' + run + ' competence' : '')
  if (long) message += ' · Midpoint rise ' + feet / 4 + ' ft'
  if (high) message += ' · Standing reach ' + reach + ' ft · Target ' + (reach + feet) + ' ft'
  if (task === 'Hop') message += ' · Spend 10 ft of movement'
  if (check === '') return message
  if (!Number.isSafeInteger(Number(check))) return message + ' · Enter a whole check total.'
  const result = Number(check) + speedBonus + run
  const margin = result - dc
  message += ' · Total ' + result + ' · '
  const edge = 'Pull up with a move action and DC 15 Climb.'
  if (task === 'Down') return message + 'Effective fall ' + Math.max(0, feet - (margin >= 0 ? 10 : 0)) + ' ft. Resolve in Falls.'
  if (high) return message + (margin >= 0 ? 'Reach the edge. ' + edge : 'Remain in the starting square.')
  if (margin < 0) return message + (!long ? 'Hop failed.' : margin < -4 ? 'Fall.' : 'Reflex DC 15 to catch the edge. ' + edge)
  return message + (trained || margin >= 5 ? 'Land upright.' : 'Land prone.')
}
