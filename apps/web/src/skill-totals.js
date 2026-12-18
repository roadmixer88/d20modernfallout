import { vehicleAdjustments } from '../../../packages/rules/vehicle-speed.js'
import { loadSkillPenalty } from '../../../packages/rules/carrying.js'
import { precisionSkill, skillCheck } from '../../../packages/rules/skill-check.js'
import { skillCheckEffects, skillMastery } from '../../../packages/rules/class-effects.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { conditionEffects } from '../../../packages/rules/conditions.js'
import { heldShield } from '../../../packages/rules/shield.js'

const poweredMovementSkills = new Set(['Drive', 'Pilot', 'Ride', 'Swim'])

export function armorSkillRules(skill, armor, character) {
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
  const shield = character && heldShield(character)
  if (shield && skill.armorPenalty && !ride) modifiers.push(['Improvised shield', -1])
  const mount = ride && !armor?.powered ? armor?.armorPenalty : null
  const fastMountPenalty = ride && shield ? (mount ?? 0) - 1 : mount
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
  const bonuses = skillCheckEffects(character, skill, effects)
  for (const entry of character.skillModifiers?.[skill.id] ?? []) {
    if (entry.source === 'Occupation competence bonus') bonuses.push({ ...entry, type: 'competence' })
  }
  return { bonuses, hasLivingSpot }
}

export function skillTotals(character, skill, activeArmor, armorRules = armorSkillRules(skill, activeArmor, character), situational = []) {
  const entries = character.skillModifiers?.[skill.id] ?? []
  const ability = getAbilityCheck(character, skill.ability, activeArmor)
  const adjustments = [...ability.rows.slice(1), ...armorRules.modifiers,
    ...loadSkillPenalty(character, skill, activeArmor), ...vehicleAdjustments(character)]
  const { bonuses, hasLivingSpot } = skillBonuses(character, skill)
  if (activeArmor?.silentSuit && skill.id === 'core.skill.move-silently') {
    bonuses.push({ source: activeArmor.name, amount: 10, type: 'equipment' })
  }
  if (activeArmor?.hideBonus && skill.id === 'core.skill.hide') {
    bonuses.push({ source: 'Chameleonic Surface', amount: activeArmor.hideBonus, type: 'untyped' })
  }
  const manual = entries.filter(entry => entry.source !== 'Occupation competence bonus')
  const check = skillCheck(skill, manual, adjustments, [...bonuses, ...situational])
  const fastMount = armorRules.fastMountPenalty ? skillCheck(skill, manual, [
    ...adjustments, [heldShield(character) ? 'Fast mount armor penalty' : `Armor penalty (${activeArmor.name})`, armorRules.fastMountPenalty],
  ], bonuses) : null
  // Recalculate all matching effects together so scoped and general Mentats
  // bonuses compete for the same skill instead of being added twice.
  const livingSpot = hasLivingSpot
    ? skillCheck(skill, manual, adjustments, skillBonuses(character, skill, true).bonuses)
    : null
  const alternate = skill.id === 'core.skill.disable-device' &&
    precisionSkill(skill, character.abilities?.find(row => row.key === 'DEX')?.mod)
  const precision = alternate && skillTotals(character, alternate, activeArmor, armorRules, situational).check
  return { entries, manual, adjustments, check, fastMount, livingSpot, precision, mastery: skillMastery(character, skill.name) }
}
