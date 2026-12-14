import { abilityModifier } from './character-creation.js'
import { checkModifier } from './dice.js'
import { featCount } from './passives.js'
import { conditionTotal, conditionRows } from './conditions.js'

export function getAbilityCheck(character, key, activeArmor) {
  const ability = character.abilities?.find(ability => ability.key === key)
  const base = checkModifier(ability?.mod)
  const temporary = character.temporary?.[key]
  const score = temporary ?? ability?.score
  const temporaryModifier = Number.isSafeInteger(temporary) ? abilityModifier(temporary) : base
  const scorePenalty = key === 'STR' || key === 'DEX' ? activeArmor?.abilityScorePenalty ?? 0 : 0
  const strengthBonus = key === 'STR' ? activeArmor?.strengthScoreBonus ?? 0 : 0
  const scoreAdjustment = scorePenalty + strengthBonus
  const armorAdjustment = Number.isSafeInteger(score) && scoreAdjustment
    ? abilityModifier(score + scoreAdjustment) - abilityModifier(score)
    : 0
  const name = ability?.name ?? key
  const rows = [[`${name} modifier`, base ?? temporaryModifier]]
  if (base !== null && temporaryModifier !== base) rows.push([`Temporary ${name} score`, temporaryModifier - base])
  if (armorAdjustment) rows.push([`${activeArmor.name} (${name} score)`, armorAdjustment])
  let effectiveScore = Number.isSafeInteger(score) ? score + scoreAdjustment : null
  const scoreEffects = conditionRows(character, ['ability.all.score', `ability.${name.toLowerCase()}.score`])
  // Fallout PDF p. 17. Maximum HP depends on CON, never STR.
  if (key === 'STR' && featCount(character, 'Adrenaline Rush') && Number.isSafeInteger(character.hp)) {
    const max = maximumHp(character)
    if (max != null && 2 * character.hp < max) scoreEffects.push(['Adrenaline Rush (perk)', 1])
  }
  let conditionAdjustment = 0
  if (effectiveScore !== null) {
    for (const [source, amount] of scoreEffects) {
      const delta = abilityModifier(effectiveScore + amount) - abilityModifier(effectiveScore)
      effectiveScore += amount
      conditionAdjustment += delta
      rows.push([`${source} (${name} score)`, delta])
    }
  }
  const modifier = temporaryModifier === null ? null : temporaryModifier + armorAdjustment + conditionAdjustment
  const adjustment = base === null || modifier === null ? null : modifier - base
  return { base, modifier, adjustment, armorAdjustment, conditionAdjustment, effectiveScore, rows }
}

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

export function conditionHitPointAdjustment(character) {
  const { conditionAdjustment } = getAbilityCheck(character, 'CON')
  return conditionAdjustment * (character.level ?? 1)
}
