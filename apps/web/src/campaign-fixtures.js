import { sampleCharacter } from './sample.js'

// Fallout pp. 7–14. Deliberately separate actual level from XP adjustment.
export const campaignSpecies = [
  { species: 'Human', adjustment: 0 },
  { species: 'Ghoul', adjustment: 0 },
  { species: 'Super Mutant', adjustment: 2 },
  { species: 'Deathclaw', adjustment: 3, hitDie: '1d10' },
]

// Isolated progression inputs, not examples of legal class entry or generated
// ability scores. Use the creation and class-entry fixtures for those checks.
export function progressionHero(species, classes, overrides = {}) {
  const template = campaignSpecies.find(s => s.species === species)
  if (!template) throw new Error('Unknown fixture species ' + species)
  const level = classes.reduce((sum, item) => sum + item.levels, 0)
  return structuredClone({
    ...sampleCharacter, id: 'fixture-' + species, created: true, classes, species, level,
    effectiveLevel: level + template.adjustment, xp: 0,
    feats: [], talents: [], specialAbilities: [], mutations: [], conditions: [],
    attacks: [], armor: [], inventory: [], carriedWeight: ['Carried weight', '0 lb'],
    ...overrides,
  })
}
