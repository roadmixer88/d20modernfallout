import { basicClasses } from '../../../packages/compendium/character-creation.js'
import { generalFeats } from '../../../packages/compendium/feat-options.js'
import { startingTraitOptions } from '../../../packages/compendium/trait-options.js'
import { parseStartingFeat } from '../../../packages/rules/starting-feats.js'

const benefits = options => new Map(options.map(item => [item.name, item.benefit]))
const feats = benefits(generalFeats)
const talents = benefits(basicClasses.flatMap(hero => hero.advancement.talents))
const traits = benefits(startingTraitOptions())

export function featBenefit(name) {
  return feats.get(name) ?? feats.get(parseStartingFeat(name).feat?.name)
}

export const talentBenefit = name => talents.get(name)
export const traitBenefit = name => traits.get(name)

export function withBenefit(details, benefit) {
  if (!benefit || details.some(([label]) => label === 'Benefit')) return details
  return [...details, ['Benefit', benefit]]
}
