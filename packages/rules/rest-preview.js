import { maximumHp } from './ability-check.js'
import { injuryStatus, pendingAttack } from './injury-recovery.js'

// Core PDF p. 143, CORE-22/60/63. Tended patients heal even before waking.
export function restPreview(character) {
  const { level, hp } = character
  if (!Number.isSafeInteger(level) || level < 1 || !Number.isSafeInteger(hp) || pendingAttack(character)) return
  const status = injuryStatus(character)
  if (status && !status.tended && !['disabled', 'healing'].includes(status.phase)) return
  const maximum = maximumHp(character)
  if (!Number.isSafeInteger(maximum) || hp > maximum) return
  return { sleep: Math.min(maximum, hp + level), bed: Math.min(maximum, hp + 2 * level) }
}
