import { combatActionBlock } from './total-defense.js'
import { pendingAttack } from './injury-recovery.js'

// Core PDF pp. 134, 136, 148. A round boundary is not necessarily the
// hero's next action. The table confirms initiative and interruption timing.
export function changeTiming(hero, event) {
  const plan = hero.initiativePlan
  const count = hero.initiativeCount
  const updated = { ...hero }
  if (!Number.isSafeInteger(count)) return { error: 'Roll initiative first.' }
  if (event.type === 'expire' && plan?.ready) {
    const { ready, ...position } = plan
    updated.initiativePlan = position
    return { updated, message: 'Unused action expired.' }
  }
  const block = combatActionBlock(hero)
  if (block || pendingAttack(hero)) return { error: block || 'Finish the current attack first.' }
  if (event.type === 'interrupt' && plan?.ready) {
    const target = event.target
    if (!target || target.id === hero.id || !Number.isSafeInteger(target.count)) {
      return { error: 'Select another participant with initiative.' }
    }
    updated.initiativeCount = target.count
    updated.initiativePlan = { before: target.id, target: target.name, replacesTurn: !!plan.ready.nextRound }
    return { updated, message: 'Resolve the declared action now. Resume the interrupted action if possible.' }
  }
  if (plan?.ready || plan?.replacesTurn) return { error: 'No regular action available.' }
  if (event.type === 'ready' && ['Attack', 'Move'].includes(event.action) && event.trigger?.trim()) {
    updated.initiativePlan = { ...plan, ready: { action: event.action, trigger: event.trigger.trim() } }
    return { updated, message: 'Readied. Confirm the trigger before acting.' }
  }
  if (event.type === 'delay') {
    if (!Number.isSafeInteger(event.count) || event.count >= count) return { error: 'Choose a lower whole initiative count.' }
    updated.initiativeCount = event.count
    updated.initiativePlan = { delayed: true }
    return { updated, message: 'Act on the lower count for the rest of combat.' }
  }
  return { error: 'Select the action and describe the trigger.' }
}

export function nextTimingRound(plan) {
  const { ready, replacesTurn, ...position } = plan
  if (ready && !ready.nextRound) position.ready = { ...ready, nextRound: true }
  return position
}
