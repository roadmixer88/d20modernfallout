import { checkModifier } from './dice.js'
import { conditionTotal } from './conditions.js'

export function reputationBonus(character) {
  const recorded = checkModifier(character.saves?.find(([name]) => name === 'Reputation')?.[1])
  if (recorded == null) return null
  return checkModifier(recorded + conditionTotal(character, 'stat.reputation'))
}

// Core PDF pp. 38–39. The observer uses one modifier, even on a Knowledge check.
export function recognition(reputation, { observer, modifier, situation, die, reaction }) {
  if (observer === 'impossible') return { recognized: false }
  if (!['int', 'knowledge'].includes(observer)) return null
  const roll = checkModifier(die)
  const bonus = checkModifier(modifier)
  const context = checkModifier(situation)
  if (!Number.isSafeInteger(reputation) || bonus == null || ![0, 2, 5, 10].includes(context)
    || roll == null || roll < 1 || roll > 20) return null
  const total = roll + reputation + bonus + context
  if (!Number.isSafeInteger(total)) return null
  const recognized = total >= 25
  const adjustment = reaction === 'helps' ? 4 : reaction === 'hurts' ? -4 : 0
  return { total, recognized, adjustment: recognized ? adjustment : 0 }
}
