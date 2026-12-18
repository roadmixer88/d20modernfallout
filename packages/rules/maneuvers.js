import { objectSizes } from './weapon-restrictions.js'

// Core PDF pp. 152–153. Inputs are opposed totals before situational bonuses.
export const combatSizes = ['Fine', 'Diminutive', ...objectSizes]
const integer = value => value !== '' && Number.isSafeInteger(Number(value))

export function maneuver(actor, draft) {
  const { action, target, attack, defense, stable, charge, distance, follow, remaining, response } = draft
  const size = combatSizes.indexOf(actor) - combatSizes.indexOf(target)
  if (!combatSizes.includes(actor) || !combatSizes.includes(target)) return 'Confirm sizes with the GM.'
  if (size < -1) return 'Target is more than one size larger.'
  const rush = action === 'Bull rush'
  const overrun = action === 'Overrun'
  if (overrun) {
    if (!integer(distance) || Number(distance) < 10) return 'Move at least 10 feet straight into the target square.'
    if (response === 'Avoid') return 'Continue moving past the target.'
    if (response !== 'Block') return 'Confirm whether the defender avoids or blocks.'
  }
  const offense = Math.max(0, size * 4) + (rush && charge ? 2 : 0)
  const resistance = Math.max(0, -size * 4) + (stable ? 4 : 0)
  const bonuses = 'Attacker +' + offense + ', defender +' + resistance + '. '
  if (!integer(attack) || !integer(defense)) return bonuses + 'Enter both whole check totals.'
  const a = Number(attack) + offense
  const b = Number(defense) + resistance
  const result = bonuses + a + ' vs ' + b + '. '
  if (a === b) return result + 'Tie. Resolve the opposed check with the GM.'
  if (a < b) {
    if (rush) return result + 'Move back 5 feet. Fall prone if the square is occupied.'
    if (!overrun) return result + 'Trip failed. Check for a counter-trip.'
    return result + 'If counter-tripped, fall prone in the target square. Otherwise move back 5 feet and stop. Fall prone if occupied.'
  }
  if (!rush) return result + 'Target falls prone.' + (overrun ? ' Continue moving.' : '')
  const extra = Math.floor((a - b) / 5) * 5
  if (follow && extra && (!integer(remaining) || Number(remaining) < 0)) return result + 'Enter available follow distance.'
  const bonus = follow && extra ? Math.min(extra, Math.floor(Number(remaining) / 5) * 5) : 0
  return result + 'Push up to ' + (5 + bonus) + ' feet.'
}
