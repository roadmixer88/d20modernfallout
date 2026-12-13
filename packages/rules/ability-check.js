import { abilityModifier } from './character-creation.js'
import { checkModifier } from './dice.js'
import { conditionRows } from './conditions.js'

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

export function conditionHitPointAdjustment(character) {
  const { conditionAdjustment } = getAbilityCheck(character, 'CON')
  return conditionAdjustment * (character.level ?? 1)
}
