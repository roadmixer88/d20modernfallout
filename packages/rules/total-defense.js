import { injuryActionBlock, pendingAttack, reconcileInjury } from './injury-recovery.js'

// CORE-58. Core PDF pp. 76, 136, 138 and Fallout PDF p. 91.
export const totalDefenseId = 'core.total-defense'
export const isDefending = sheet => sheet.conditions?.some(row =>
  row.kind === 'ability' && row.sourceId === totalDefenseId) ?? false

export function combatActionBlock(sheet) {
  const injury = injuryActionBlock(sheet)
  if (injury) return injury
  if (sheet.abilityUses?.['round:suppression']) return 'Suppressing fire used your full round.'
  if (isDefending(sheet)) return sheet.hp <= 0
    ? 'Total Defense uses your one disabled action this round.'
    : 'Only movement is allowed during Total Defense. Moving can still provoke attacks of opportunity.'
}

// Core p. 142. A helpless hero cannot keep actively defending.
export function reconcileCombatState(previous, next) {
  const sheet = reconcileInjury(previous, next)
  if (!isDefending(sheet) || !injuryActionBlock(sheet)) return sheet
  return { ...sheet, conditions: sheet.conditions.filter(row => row.sourceId !== totalDefenseId) }
}

function trainedTumble(sheet) {
  const tumble = sheet.skills?.find(skill => skill.id === 'core.skill.tumble' || skill.name === 'Tumble')
  return tumble?.ranks >= 5
}

export function totalDefenseBonus(sheet) {
  return trainedTumble(sheet) ? 6 : 4
}

// Core PDF pp. 76, 82, 136–138. Fighting defensively accompanies attacks.
export function defensiveDodge(sheet) {
  return trainedTumble(sheet) ? 3 : 2
}

export function fightingDefensively(sheet) {
  return sheet.combatChoices?.fightingDefensively && !combatActionBlock(sheet)
}

// Future PDF p. 21. This stacks separately from the ordinary dodge bonus.
export function masterDefenderBonus(level) {
  return level >= 10 ? 6 : level >= 7 ? 4 : level >= 4 ? 2 : 0
}

export function startTotalDefense(sheet) {
  if (pendingAttack(sheet)) return { error: 'Finish the pending attack first.' }
  const error = !isDefending(sheet) && combatActionBlock(sheet)
  if (error) return { error }
  if (isDefending(sheet)) return { error: 'Total Defense is already active.' }
  const condition = {
    kind: 'ability', id: crypto.randomUUID(), sourceId: totalDefenseId, name: 'Total Defense',
    duration: 'round', rounds: 1,
    effects: [{ op: 'add', target: 'defense.total', value: totalDefenseBonus(sheet), bonusType: 'dodge' }],
  }
  return { updated: { ...sheet, conditions: [...(sheet.conditions ?? []), condition] } }
}
