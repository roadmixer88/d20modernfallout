import { maximumHp, getAbilityCheck } from './ability-check.js'
import { d20ConditionRows } from './conditions.js'
import { checkModifier } from './dice.js'
import { activeSaveDrawbacks, featCount, passiveStatRows, withoutPassiveDuplicates } from './passives.js'
export { maximumHp, maximumHitPoints } from './ability-check.js'

// Fallout PDF p. 17, campaign ruling. Include exactly one fifth of maximum HP.
function dieHardActive(character) {
  if (!featCount(character, 'Die Hard') || !Number.isSafeInteger(character.hp)) return false
  const max = maximumHp(character)
  return max != null && 5 * character.hp <= max
}

export function maximumHpChange(before, after) {
  const previous = maximumHp(before)
  const next = maximumHp(after)
  return previous === null || next === null ? 0 : next - previous
}

// Core PDF pp. 133–134. The recorded total already includes the original ability.
export const saveAbilities = Object.freeze({ Fortitude: 'CON', Reflex: 'DEX', Will: 'WIS' })
const sum = rows => rows.reduce((total, [, amount]) => total + amount, 0)

export function savingThrow(character, name, { activeArmor, radiation = false } = {}) {
  const [, recorded, details] = character.saves?.find(([label]) => label === name) ?? []
  const base = checkModifier(recorded)
  if (base === null || !Object.hasOwn(saveAbilities, name)) return { modifier: null, rows: [] }

  const ability = getAbilityCheck(character, saveAbilities[name], activeArmor)
  const rows = (details ?? ability.rows.slice(0, 1)).flatMap(([label, value]) => {
    const amount = checkModifier(value)
    return amount === null ? [] : [[label, amount]]
  })
  const remaining = base - sum(rows)
  if (remaining || !rows.length) rows.push([details ? 'Other recorded modifiers' : 'Base save and other recorded modifiers', remaining])
  if (ability.adjustment !== null) rows.push(...ability.rows.slice(1))

  const dieHard = dieHardActive(character)
  if (dieHard && !rows.some(([label]) => label === 'Die Hard')) rows.push(['Die Hard', 5])
  const targets = ['save.' + name.toLowerCase(), 'save.all']
  const againstRadiation = radiation && name === 'Fortitude'
  if (againstRadiation) targets.push('save.fortitude.bonusFromRadX', 'save.radiation')
  // Apply context before stacking. FALLOUT-23 caps Rad-X within conditionEffects.
  const conditions = d20ConditionRows(character, targets, scope => againstRadiation && scope.against === 'radiation')
  const credits = passiveStatRows(character, name)
  const drawback = activeSaveDrawbacks(character).find(item => item.save === name)
  if (drawback) {
    const penalty = [drawback.name, -2]
    credits.push(penalty)
    rows.push(...withoutPassiveDuplicates([penalty], rows))
  }
  if (dieHard) credits.push(['Die Hard', 5])
  rows.push(...withoutPassiveDuplicates(conditions, credits))
  return { modifier: sum(rows), rows }
}
