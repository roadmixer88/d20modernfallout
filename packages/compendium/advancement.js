import generation from '../../rules/converted/core-character-generation.json' with { type: 'json' }
import { basicClasses, startingSpecies } from './character-creation.js'

export const levelBenefits = generation.records.find(r => r.id === 'core.table.experience-and-level-dependent-benefits').rows

// Keep basic classes available offline. Use only the published catalog for advanced options.
export function progressionCatalog(character, published = []) {
  const species = startingSpecies.find(s => s.name === character.species)
  const basics = basicClasses.map(hero => ({
    id: hero.id, name: hero.name, basic: true, hitDie: '1d' + hero.hitDie,
    progression: hero.progression, source: { ...hero.source, file: hero.sourcePdf },
    advancement: hero.advancement,
  }))
  const advanced = published.filter(item => item.kind === 'class' && !basics.some(c => c.id === item.id))
  return {
    classes: [...basics, ...advanced], levelBenefits,
    levelAdjustment: species?.effectiveCharacterLevelAdjustment ?? (character.species ? null : 0),
    hitDieOverride: species?.hitDieOverride,
  }
}
