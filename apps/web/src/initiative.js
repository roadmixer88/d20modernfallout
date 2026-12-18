import { startingTraits } from '../../../packages/compendium/character-creation.js'
import { checkModifier } from '../../../packages/rules/dice.js'
import { signedModifier } from '../../../packages/rules/skill-check.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { d20ConditionRows } from '../../../packages/rules/conditions.js'

export function initiativeTotal(character, [label, value, details], activeArmor) {
  const recorded = checkModifier(value)
  if (recorded === null) return [label, value, details ?? [['Recorded initiative', value]]]

  const ability = getAbilityCheck(character, 'DEX', activeArmor)
  const baseline = details ? [...details] : []
  if (!details) {
    if (ability.base !== null) baseline.push(['Dexterity', signedModifier(ability.base)])
    if (character.feats?.some(({ name }) => name === 'Improved Initiative')) baseline.push(['Improved Initiative', '+4'])
    for (const { name } of character.specialAbilities ?? []) {
      const trait = startingTraits.find(trait => trait.name === name)
      const amount = trait?.effects
        .filter(effect => effect.op === 'add' && effect.target === 'initiative' && !effect.scope)
        .reduce((sum, effect) => sum + effect.value, 0)
      if (amount) baseline.push([name, signedModifier(amount)])
    }
  }
  const remaining = recorded - baseline.reduce((sum, [, amount]) => sum + (checkModifier(amount) ?? 0), 0)
  if (remaining || !baseline.length) baseline.push(['Other recorded initiative modifiers', signedModifier(remaining)])

  const changes = [...ability.rows.slice(1), ...d20ConditionRows(character, ['initiative.check'])]
  return [label, signedModifier(recorded + changes.reduce((sum, [, amount]) => sum + amount, 0)), [
    ...baseline, ...changes.map(([name, amount], index) => [name, signedModifier(amount), `initiative-${index}`]),
  ]]
}
