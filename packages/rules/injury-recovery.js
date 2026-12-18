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
  if (state?.phase === 'dead' || hp <= -10 || (con != null && con <= 0)) return { phase: 'dead' }
  if (!Number.isSafeInteger(hp) || hp > 0) return null
  if (hp === 0 && state?.phase !== 'stable') return { phase: 'disabled' }
  const phase = ['stable', 'awake', 'healing'].includes(state?.phase) ? state.phase : 'dying'
  const tended = phase !== 'dying' && state?.tended === true
  const check = phase === 'awake' && tended ? undefined : checks[phase]
  // Core p. 26, CORE-63. Remaining awake does not stabilize the hero.
  const conscious = phase === 'dying' && !state?.unconscious &&
    character.talents?.some(t => t.id === 'core.talent.remain-conscious' || (t.name ?? t) === 'Remain Conscious')
  return { phase, tended, check, conscious, target: 'injury.' + phase + '.' + hp }
}

// Core PDF pp. 132, 142–143. Required saves and care from others remain available.
export function actsAsDisabled(character) {
  const status = injuryStatus(character)
  return Boolean(status?.conscious || ['disabled', 'awake', 'healing'].includes(status?.phase))
}

// CORE-22, CORE-63. Reserve at the attack roll. Confirmation and damage
// belong to that same action. Complete once, even across save/reload.
const pendingKey = 'round:disabled-attack'
const spentKey = 'round:disabled-action'
export const pendingAttack = character => Boolean(character.abilityUses?.[pendingKey])
export function reserveAttack(character) {
  return { ...character, abilityUses: { ...character.abilityUses, [pendingKey]: 1 } }
}

// Core pp. 142–143. A dead hero cannot finish an interrupted attack.
// Do not carry its outstanding cost into a subsequent revival.
export function clearFatalAttack(character) {
  if (!pendingAttack(character) || injuryStatus(character)?.phase !== 'dead') return character
  const abilityUses = { ...character.abilityUses, [spentKey]: 1 }
  delete abilityUses[pendingKey]
  return { ...character, abilityUses }
}

export function finishDisabledAction(character, action) {
  const interrupted = clearFatalAttack(character)
  if (interrupted !== character && action === 'attack') return { updated: interrupted, message: 'Attack interrupted by death.' }
  const pending = pendingAttack(character)
  if (pending ? action !== 'attack' : !['move', 'strenuous'].includes(action) ||
      !actsAsDisabled(character) || injuryActionBlock(character)) {
    return { error: 'No disabled action available.' }
  }
  const uses = { ...character.abilityUses, [spentKey]: 1 }
  delete uses[pendingKey]
  const cost = action === 'move' ? 0 : 1
  const updated = { ...character, hp: character.hp - cost, abilityUses: uses }
  return { updated: reconcileInjury(character, updated), message: cost ? 'Action complete · −1 HP.' : 'Move complete.' }
}

export function injuryActionBlock(character) {
  const status = injuryStatus(character)
  if (status?.phase === 'dead') return 'A dead character cannot act.'
  if (status?.phase === 'stable' || (status?.phase === 'dying' && !status.conscious)) return 'An unconscious character cannot act.'
  if (character.abilityUses?.[spentKey]) return 'You already used your disabled action this round.'
}

// Core pp. 142–143, 182. Expiring effects can restore the maximum but
// cannot restore life. Constitution death can occur even at positive HP.
export function preserveDeath(previous, update) {
  if (injuryStatus(previous)?.phase !== 'dead') return update
  const hp = Math.min(previous.hp, update.hp)
  return { ...update, hp, injuryRecovery: hp <= -10 ? undefined : { phase: 'dead' } }
}

// An injury workflow ends at positive HP. A new hit cannot inherit a
// previous stabilization. A failed daily check explicitly retains wakefulness.
export function reconcileInjury(previous, next) {
  next = clearFatalAttack(next)
  if (!next.injuryRecovery || next.injuryRecovery.phase === 'dead') return next
  if (next.hp > 0 || next.hp <= -10) {
    return { ...next, injuryRecovery: undefined }
  }
  if (next.hp < previous?.hp && next.injuryRecovery === previous.injuryRecovery) {
    const unconscious = next.injuryRecovery.unconscious || next.injuryRecovery.phase === 'stable'
    return { ...next, injuryRecovery: unconscious ? { phase: 'dying', unconscious: true } : undefined }
  }
  return next
}

export function resolveInjury(character, action, entry) {
  const status = injuryStatus(character)
  if (!status || ['dead', 'disabled'].includes(status.phase)) return { error: 'No recovery check is due.' }
  let { phase, tended, check } = status
  let hp = character.hp
  let message
  if (action === 'fall-unconscious' && status.conscious) {
    return { updated: { ...character, injuryRecovery: { phase, unconscious: true } }, message: 'Unconscious.' }
  }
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
  if (phase === 'stable' && status.conscious) phase = 'awake'
  const injuryRecovery = { phase, tended }
  if (phase === 'dying' && character.injuryRecovery?.unconscious) injuryRecovery.unconscious = true
  return { updated: { ...character, hp, injuryRecovery }, message }
}
