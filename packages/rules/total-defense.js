// CORE-58. Core PDF pp. 76, 136, 138 and Fallout PDF p. 91.
export const totalDefenseId = 'core.total-defense'
export const isDefending = sheet => sheet.conditions?.some(row =>
  row.kind === 'ability' && row.sourceId === totalDefenseId) ?? false

export function totalDefenseBonus(sheet) {
  const tumble = sheet.skills?.find(skill => skill.id === 'core.skill.tumble' || skill.name === 'Tumble')
  return tumble?.ranks >= 5 ? 6 : 4
}

// Future PDF p. 21. This stacks separately from the ordinary dodge bonus.
export function masterDefenderBonus(level) {
  return level >= 10 ? 6 : level >= 7 ? 4 : level >= 4 ? 2 : 0
}

export function startTotalDefense(sheet) {
  if (isDefending(sheet)) return { error: 'Total Defense is already active.' }
  const condition = {
    kind: 'ability', id: crypto.randomUUID(), sourceId: totalDefenseId, name: 'Total Defense',
    duration: 'round', rounds: 1,
    effects: [{ op: 'add', target: 'defense.total', value: totalDefenseBonus(sheet), bonusType: 'dodge' }],
  }
  return { updated: { ...sheet, conditions: [...(sheet.conditions ?? []), condition] } }
}
