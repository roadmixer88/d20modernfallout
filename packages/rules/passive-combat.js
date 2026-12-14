import { getAbilityCheck } from './ability-check.js'
import { abilityModifier } from './character-creation.js'

const hasTalent = (character, id, name) =>
  character.talents?.some(talent => talent.id === id || talent.name === name)

// Core Rulebook PDF pp. 22, 25. The upper tiers give a total, not a
// separate modifier for every prerequisite still listed on the sheet.
export function meleeSmash(character) {
  if (hasTalent(character, 'core.talent.advanced-melee-smash', 'Advanced Melee Smash')) return 3
  if (hasTalent(character, 'core.talent.improved-melee-smash', 'Improved Melee Smash')) return 2
  return hasTalent(character, 'core.talent.melee-smash', 'Melee Smash') ? 1 : 0
}

export function toughReduction(character) {
  for (let tier = 3; tier > 0; tier--) {
    if (hasTalent(character, 'core.talent.damage-reduction-' + tier, 'Damage Reduction ' + tier + '/—')) return tier
  }
  return 0
}

// Fallout d20 Rules PDF pp. 15, 21. Both adjustments change the combat
// score before rounding. Ordinary Strength checks and skills are unaffected.
function strengthBoost(character, intelligence) {
  const bruiser = character.specialAbilities?.some(item => item.name === 'Bruiser')
  const bully = hasTalent(character, 'fallout.talent.big-bully-3', 'Big Bully 3') ? 2
    : hasTalent(character, 'fallout.talent.big-bully-1', 'Big Bully 1') ? 1 : 0
  return {
    label: [bruiser && 'Bruiser', bully && 'Big Bully'].filter(Boolean).join(' + '),
    amount: Number(!!bruiser) + bully * Math.max(1, -intelligence),
  }
}

export function combatStrength(character) {
  const score = key => character.abilities.find(ability => ability.key === key)?.score
  return abilityModifier(score('STR') + strengthBoost(character, abilityModifier(score('INT') ?? 10)).amount)
}

export function combatStrengthCheck(character, armor, forAttack = false) {
  const strength = getAbilityCheck(character, 'STR', armor)
  const { label, amount } = strengthBoost(character, getAbilityCheck(character, 'INT').modifier)
  if (!amount || strength.effectiveScore === null || strength.modifier === null || strength.base === null) return strength
  const modifier = strength.modifier + abilityModifier(strength.effectiveScore + amount) - abilityModifier(strength.effectiveScore)
  // Attack totals already include the permanent combat modifier at creation
  // and advancement. Damage rolls start with ordinary Strength instead.
  const base = forAttack ? combatStrength(character) : strength.base
  const adjustment = modifier - base
  const rows = [...strength.rows]
  if (forAttack) rows[0] = ['Strength modifier (' + label + ')', base]
  const difference = adjustment - strength.adjustment
  if (difference) rows.push([label, difference])
  return { ...strength, modifier, base, adjustment, rows }
}

// D20 Future PDF p. 21. Unhindered affects the armor check penalty only.
export function armorCheckPenalty(character, penalty) {
  const unhindered = character.classes?.some(hero =>
    (hero.name === 'Dreadnought' || hero.id === 'future.class.dreadnought') && hero.levels >= 1)
  return unhindered && penalty < 0 ? Math.min(0, penalty + 2) : penalty
}
