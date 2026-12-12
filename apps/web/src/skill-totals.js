import { characterSkills } from '../../../packages/compendium/skills.js'
import { skillCheck } from '../../../packages/rules/skill-check.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { conditionEffects } from '../../../packages/rules/conditions.js'

const poweredMovementSkills = new Set(['Drive', 'Pilot', 'Ride', 'Swim'])

export function armorSkillRules(skill, armor) {
  const ride = skill.id === 'core.skill.ride'
  const poweredNonproficiency = armor?.powered && !armor.proficient
  const applies = poweredNonproficiency
    ? skill.armorPenalty || poweredMovementSkills.has(skill.name)
    : skill.armorPenalty && !ride && !(armor?.powered && skill.id === 'core.skill.balance')
  const modifiers = []
  if (applies && armor?.armorPenalty) modifiers.push([`Armor penalty (${armor.name})`, armor.armorPenalty])
  if (skill.id === 'core.skill.move-silently' && armor?.moveSilentlyPenalty) {
    modifiers.push([`Movement noise (${armor.name})`, armor.moveSilentlyPenalty])
  }
  const fastMountPenalty = ride && !armor?.powered ? armor?.armorPenalty : null
  let note = 'Does not apply'
  if (skill.armorPenalty) note = armor === undefined ? skill.armorNote ?? 'May apply' : 'No active penalty'
  if (fastMountPenalty) note = skill.armorNote
  if (modifiers.length) note = 'Applies'
  return { modifiers, fastMountPenalty, note }
}

function skillBonuses(character, skill, livingTarget = false) {
  const id = skill.id.split('.').at(-1)
  const targets = ['skill.check', `skill.${id}.check`, 'roll.all', 'roll.d20']
  let hasLivingSpot = false
  const effects = conditionEffects(character, targets, scope => {
    if (scope.skill !== id) return false
    if (id === 'spot' && scope.target === 'living creature' && scope.maxDistanceFeet === 30) {
      // Offer the alternative check even if a stronger family effect wins.
      hasLivingSpot = true
      return livingTarget
    }
    return Object.keys(scope).every(key => key === 'skill' || key.startsWith('duration'))
  })
  const bonuses = effects.map(({ source, value, bonusType }) => ({ source, amount: value, type: bonusType }))
  return { bonuses, hasLivingSpot }
}

export function skillTotals(character, skill, activeArmor, armorRules = armorSkillRules(skill, activeArmor)) {
  const entries = character.skillModifiers?.[skill.id] ?? []
  const ability = getAbilityCheck(character, skill.ability, activeArmor)
  const adjustments = [...ability.rows.slice(1), ...armorRules.modifiers]
  const { bonuses, hasLivingSpot } = skillBonuses(character, skill)
  const check = skillCheck(skill, entries, adjustments, bonuses)
  const fastMount = armorRules.fastMountPenalty ? skillCheck(skill, entries, [
    ...adjustments, [`Armor penalty (${activeArmor.name})`, armorRules.fastMountPenalty],
  ], bonuses) : null
  // Recalculate all matching effects together so scoped and general Mentats
  // bonuses compete for the same skill instead of being added twice.
  const livingSpot = hasLivingSpot
    ? skillCheck(skill, entries, adjustments, skillBonuses(character, skill, true).bonuses)
    : null
  return { entries, adjustments, check, fastMount, livingSpot }
}

export function previewSkillTotal(character, skill, activeArmor) {
  // Legacy sheets store names without IDs. Use the same resolved catalog entry
  // as the Skills view for training, armor and manual modifier lookup.
  const resolved = characterSkills(character).find(entry => entry.id === skill.id || entry.name === skill.name)
  return resolved ? skillTotals(character, resolved, activeArmor).check.total : 'Not recorded'
}
