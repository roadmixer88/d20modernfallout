import { characterSkills } from '../../../packages/compendium/skills.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { abilityRollRows } from '../../../packages/rules/conditions.js'
import { savingThrow } from '../../../packages/rules/character-totals.js'
import { checkModifier } from '../../../packages/rules/dice.js'
import { skillTotals } from './skill-totals.js'
import { conditionTargets } from './views/condition-targets.js'

export function activationChoices(character, equipment, ability) {
  if (!ability.choice) return []
  return conditionTargets(character, equipment).filter(({ group, target }) =>
    ability.choice === 'craft' ? target.startsWith('skill.craft-') :
    ability.choice === 'attack' ? target.startsWith('attack.named.') :
      group === (ability.choice === 'skill' ? 'Individual skills' : 'Ability checks'))
}

export function activationCheck(actor, check, armor) {
  let modifier = 0
  let rows = []
  let targets = []
  if (check.ability) {
    const base = getAbilityCheck(actor, check.ability, armor)
    if (base.modifier == null) return
    const effects = abilityRollRows(actor, check.ability)
    modifier = base.modifier + effects.reduce((sum, [, value]) => sum + value, 0)
    rows = [...base.rows, ...effects]
    targets = ['ability.check', 'ability.' + check.ability + '.check']
  } else if (check.save) {
    const save = savingThrow(actor, check.save, { activeArmor: armor })
    modifier = save.modifier
    rows = save.rows
    targets = ['save.all', 'save.' + check.save.toLowerCase()]
  } else if (check.skill) {
    const skill = characterSkills(actor).find(s => s.id.split('.').at(-1) === check.skill)
    if (!skill) return
    const result = skillTotals(actor, skill, armor, undefined, check.bonuses).check
    modifier = checkModifier(result.total)
    rows = result.rollRows
    targets = ['skill.check', 'skill.' + check.skill + '.check']
  }
  if (modifier == null) return
  if (check.bonus) {
    rows = [...rows, [check.bonusLabel ?? 'Class feature', check.bonus]]
    modifier += check.bonus
  }
  return { modifier, rows, targets }
}
