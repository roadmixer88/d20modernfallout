import { conditionHitPointAdjustment, getAbilityCheck } from './ability-check.js'
import { conditionTotal, d20ConditionRows } from './conditions.js'
import { checkModifier } from './dice.js'

// Core PDF pp. 40–41, 143, 216. Retain the sheet's one-HP-per-level
// floor for the maximum only. Temporary HP pools are independent.
export function maximumHitPoints(character) {
  const base = checkModifier(character.play?.find(([label]) => label === 'Max HP')?.[1])
  if (base === null) return { base, effective: null, appliedDelta: null }
  const adjustment = conditionHitPointAdjustment(character) + conditionTotal(character, 'stat.max-hp')
  const floor = character.level ?? 1
  const effective = Math.max(floor, base + adjustment)
  return { base, effective, appliedDelta: effective - base, adjustment, floor }
}

export function maximumHp(character) {
  return maximumHitPoints(character).effective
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

  const targets = ['save.' + name.toLowerCase(), 'save.all']
  const againstRadiation = radiation && name === 'Fortitude'
  if (againstRadiation) targets.push('save.fortitude.bonusFromRadX', 'save.radiation')
  // Apply context before stacking. FALLOUT-23 caps Rad-X within conditionEffects.
  rows.push(...d20ConditionRows(character, targets, scope => againstRadiation && scope.against === 'radiation'))
  return { modifier: sum(rows), rows }
}
