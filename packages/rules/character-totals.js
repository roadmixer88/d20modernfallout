import { maximumHp, getAbilityCheck } from './ability-check.js'
import { d20ConditionRows } from './conditions.js'
import { checkModifier } from './dice.js'
import { vehicleAdjustments } from './vehicle-speed.js'
import { activeSaveDrawbacks, featCount, hasMutation, immuneHazards, passiveStatRows, withoutPassiveDuplicates } from './passives.js'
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

// Use the same scoped targets for calculation and consuming a prepared save.
export function saveTargets(name, against, inhaled = false) {
  const targets = ['save.' + name.toLowerCase(), 'save.all']
  if (against) targets.push('save.' + against)
  if (against === 'disease' && inhaled) targets.push('save.airborne')
  if (against === 'fear' && name === 'Will') targets.push('save.will.fear')
  return targets
}

export function savingThrow(character, name, { activeArmor, radiation = false, against, inhaled = false } = {}) {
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
  let hazard = name === 'Fortitude' && (radiation ? 'radiation' : against)
  if (against === 'fear' || (name === 'Reflex' && against === 'exterior')) hazard = against
  const airborneDisease = hazard === 'disease' && inhaled
  const targets = saveTargets(name, hazard, airborneDisease)
  if (hazard === 'exterior') rows.push(...vehicleAdjustments(character))
  if (hazard === 'radiation') targets.push('save.fortitude.bonusFromRadX')
  // Apply context before stacking. FALLOUT-23 caps Rad-X within conditionEffects.
  const conditions = d20ConditionRows(character, targets, scope => hazard && (scope.against === hazard || (airborneDisease && scope.against === 'airborne')))
  const credits = passiveStatRows(character, name)
  // Fallout pp. 15, 73–75. Count each source once on older sheets with manual entries.
  if (hazard) {
    const trait = label => character.specialAbilities?.some(item => (item.name ?? item) === label)
    const protection = []
    // Future pp. 16, 210. The mutation grants the same feat, even below Con 13.
    if (immuneHazards.includes(hazard) && (featCount(character, 'Ultra Immune System') || hasMutation(character, 'Ultra Immune System'))) {
      protection.push(['Ultra Immune System', 2])
    }
    if (hazard === 'radiation' && trait('Glowing One')) protection.push(['Glowing One', 2])
    if (['radiation', 'poison'].includes(hazard) && trait('Fast Metabolism')) protection.push(['Fast Metabolism', -4])
    if ((airborneDisease || ['radiation', 'airborne'].includes(hazard)) && activeArmor?.matchingHelmet && !activeArmor.fitting?.stripped) {
      protection.push(['Matching helmet', activeArmor.helmetBonus ?? 5])
    }
    if (hazard === 'electrical' && activeArmor?.electricalBonus) protection.push(['Tesla Armor', activeArmor.electricalBonus])
    credits.push(...protection)
    rows.push(...withoutPassiveDuplicates(protection, rows))
  }
  for (const drawback of activeSaveDrawbacks(character)) {
    if (drawback.save !== name || (drawback.hazards && !drawback.hazards.includes(hazard))) continue
    const penalty = [drawback.name, -2]
    credits.push(penalty)
    rows.push(...withoutPassiveDuplicates([penalty], rows))
  }
  if (dieHard) credits.push(['Die Hard', 5])
  rows.push(...withoutPassiveDuplicates(conditions, credits))
  return { modifier: sum(rows), rows }
}
