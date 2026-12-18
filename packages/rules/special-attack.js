import { jinxedFailure } from './jinxed.js'
import { unarmedHit } from './unarmed.js'

// Read the retained natural die and the latest total after AP or rerolls.
export function specialAttackHit(entry, defense) {
  const die = entry.roll.dice[0]
  return !jinxedFailure(entry.exposed, die) && unarmedHit(die, 0, defense, entry.result)
}
