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
  // Use the same adjudicated text as the compendium without bundling the source books.
  const featureRecords = new Map(published.filter(item => item.kind === 'rule').map(item => [item.id, item]))
  const advanced = published.filter(item => item.kind === 'class' && !basics.some(c => c.id === item.id))
    .map(hero => ({ ...hero, featureRecords }))
  return {
    classes: [...basics, ...advanced], levelBenefits,
    mutations: published.filter(item => item.kind === 'mutation' || item.kind === 'drawback'),
    powers: published.filter(item => item.kind === 'psionic-power' && item.eligibility === 'progression-gated'),
    levelAdjustment: species?.effectiveCharacterLevelAdjustment ?? (character.species ? null : 0),
    hitDieOverride: species?.hitDieOverride,
  }
}
