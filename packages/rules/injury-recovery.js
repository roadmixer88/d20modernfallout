import { getAbilityCheck } from './ability-check.js'
import { saveSucceeded } from './damage.js'

// Core PDF pp. 132, 142–143 and CORE-60. Advance only when the player
// resolves the appropriate in-game interval, never from elapsed wall time.
const checks = {
  dying: 'Stabilization',
  stable: 'Hourly wake-up',
  awake: 'Daily natural healing',
}

export function injuryStatus(character) {
  const { hp, injuryRecovery: state } = character
  const con = getAbilityCheck(character, 'CON').effectiveScore
  if (hp <= -10 || (con != null && con <= 0)) return { phase: 'dead' }
  if (!Number.isSafeInteger(hp) || hp > 0) return null
  if (hp === 0 && state?.phase !== 'stable') return { phase: 'disabled' }
  const phase = ['stable', 'awake', 'healing'].includes(state?.phase) ? state.phase : 'dying'
  const tended = phase !== 'dying' && state?.tended === true
  const check = phase === 'awake' && tended ? undefined : checks[phase]
  return { phase, tended, check, target: 'injury.' + phase + '.' + hp }
}

// An injury workflow ends at positive HP. A new hit cannot inherit a
// previous stabilization. A failed daily check explicitly retains wakefulness.
export function reconcileInjury(previous, next) {
  if (!next.injuryRecovery) return next
  if (next.hp > 0 || next.hp <= -10 || (next.hp < previous?.hp && next.injuryRecovery === previous.injuryRecovery)) {
    return { ...next, injuryRecovery: undefined }
  }
  return next
}

export function resolveInjury(character, action, entry) {
  const status = injuryStatus(character)
  if (!status || ['dead', 'disabled'].includes(status.phase)) return { error: 'No recovery check is due.' }
  let { phase, tended, check } = status
  let hp = character.hp
  let message
  if (action === 'stabilize' && phase === 'dying') {
    phase = 'stable'
    tended = true
    message = 'Stabilized with help. HP unchanged.'
  } else if (action === 'revive' && phase === 'stable') {
    phase = 'awake'
    message = 'Conscious and disabled. HP unchanged.'
  } else if (action === 'care' && (phase === 'stable' || phase === 'awake')) {
    tended = !tended
    message = tended ? 'Receiving care.' : 'No longer receiving care.'
  } else if (action === 'save' && check && !entry?.resolved && entry?.targets?.includes(status.target)) {
    const success = saveSucceeded(entry, 20)
    const loss = !success && phase !== 'stable'
    if (loss) hp -= 1
    if (success) phase = { dying: 'stable', stable: 'awake', awake: 'healing' }[phase]
    message = check + (success ? ' succeeded.' : ' failed.') + (loss ? ' Lost 1 HP.' : '')
  } else return { error: 'Review the current injury before continuing.' }
  return { updated: { ...character, hp, injuryRecovery: { phase, tended } }, message }
}
