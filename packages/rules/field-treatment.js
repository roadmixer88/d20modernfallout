import { maximumHp } from './ability-check.js'
import { injuryStatus, pendingAttack } from './injury-recovery.js'

// Core pp. 75–76, 143. The caregiver confirms the check and elapsed time.
export function fieldTreatment(character, result) {
  const { hp, level } = character
  const phase = injuryStatus(character)?.phase
  if (phase === 'dead' || pendingAttack(character)) return
  if (phase === 'dying') return { phase }
  const maximum = maximumHp(character)
  if (!Number.isSafeInteger(maximum) || !Number.isSafeInteger(hp) || hp > maximum) return
  const gain = result === 'care' && Number.isSafeInteger(level) && level > 0 ? 3 * level
    : /^[1-4]$/.test(result) && hp < maximum ? Number(result) : null
  return { phase, wounded: hp < maximum, total: gain === null ? null : Math.min(maximum, hp + gain) }
}
