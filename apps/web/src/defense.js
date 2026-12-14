import { basicClasses, startingSpecies, startingTraits } from '../../../packages/compendium/character-creation.js'
import { originModifiers } from '../../../packages/rules/character-creation.js'
import { resolveDefense } from '../../../packages/rules/defense.js'

function classBreakdown(classes = []) {
  return classes.flatMap(({ name, levels }) => {
    const amount = basicClasses.find(heroClass => heroClass.name === name)?.defenseByLevel[levels]
    return amount == null ? [] : [[`Class bonus (${name} ${levels})`, amount]]
  })
}

export function defenseTotal(character, stat, activeArmor, context) {
  const species = startingSpecies.find(item => item.name === character.species)
  const traits = startingTraits.filter(trait => character.specialAbilities?.some(item => item.name === trait.name))
  return resolveDefense(character, stat, activeArmor, classBreakdown(character.classes), originModifiers(species, traits), context)
}
