import { falloutActivations } from '../../../packages/rules/fallout-activations.js'
import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { startingSpecies } from '../../../packages/compendium/character-creation.js'
import { previewLevel, progressionState } from '../../../packages/rules/advancement.js'
import { campaignSpecies, progressionHero } from './campaign-fixtures.js'
import { classTables } from './campaign-progression-baseline.js'
import { loadCharacter, saveCharacter } from './character-storage.js'

const published = listCampaignRules()
const catalog = species => progressionCatalog({ species }, published)
const values = ([attack, fortitude, reflex, will, defense, reputation]) =>
  ({ attack, fortitude, reflex, will, defense, reputation })

test('Campaign fixtures enumerate every playable species, published class and class level', () => {
  expect(startingSpecies.map(s => s.name).sort()).toEqual(campaignSpecies.map(s => s.species).sort())
  const { classes } = catalog('Human')
  expect(classes.map(c => c.id).sort()).toEqual(classTables.map(c => c.id).sort())
  for (const { id, name, hitDie, rows } of classTables) {
    const item = classes.find(c => c.id === id)
    expect(item).toMatchObject({ name, hitDie })
    expect(item.progression.rows.map(r => r.level)).toEqual(rows.map((_, i) => i + 1))
  }
})

// Core pp. 19, 40–42. Compare cumulative contributions, never summed class
// rows. A one-level basic class exercises multiclass totals at every step.
test.each(classTables)('Class projection for $name across every level and species', ({ name, id, rows, hitDie }) => {
  const base = classTables.find(c => c.name === (name === 'Strong' ? 'Smart' : 'Strong'))
  for (const speciesCase of campaignSpecies) {
    const { species, adjustment } = speciesCase
    const data = catalog(species)
    const classes = [{ name: base.name, levels: 1 }]
    let sheet = progressionHero(species, classes)
    let state = progressionState(sheet, data)
    for (const [index, row] of rows.entries()) {
      const where = species + ' / ' + name + ' ' + (index + 1)
      expect(state.issue, where).toBeUndefined()
      const next = state.options.find(option => option.hero.id === id)
      expect(next?.row.values, where).toEqual(values(row))
      const preview = previewLevel(sheet, data, state, next)
      const total = values(row.map((amount, i) => amount + base.rows[0][i]))
      expect(preview.projected, where).toEqual(total)
      expect(preview.hp?.hitDie, where).toBe(speciesCase.hitDie ?? hitDie)
      sheet = progressionHero(species, [...classes, { name, id, levels: index + 1 }])
      state = progressionState(sheet, data)
      expect(state.current, where).toEqual(total)
      expect(state.effective, where).toBe(index + 2 + adjustment)
    }
    expect(state.issue).toBeUndefined()
    expect(state.options.some(o => o.hero.id === id)).toBe(false)
  }
})

test.each(campaignSpecies)('$species reload keeps actual levels, ECL and an ability increase separate', ({ species, adjustment }) => {
  const data = new Map()
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  const sheet = progressionHero(species, [{ name: 'Strong', levels: 2 }, { name: 'Smart', levels: 1 }])
  sheet.abilities.find(a => a.key === 'CON').score = 13
  saveCharacter(storage, sheet)
  const restored = loadCharacter(storage)
  expect(restored.id).toBe(sheet.id)
  const rules = catalog(species)
  const state = progressionState(restored, rules)
  expect(state.next).toMatchObject({ level: 4, abilityIncreaseNumber: 1, classSkillMaxRanks: 7 })
  expect(state.threshold).toBe((3 + adjustment) * (4 + adjustment) * 500)
  const strong = state.options.find(o => o.hero.name === 'Strong')
  const preview = previewLevel(restored, rules, state, strong, 'CON')
  expect(preview.hp.retroactive).toBe(3)
  expect(preview.projected).toEqual(values([3, 2, 1, 2, 2, 1]))
})

test.each([
  ['Den Mother', 'Den Leader', 'fallout.class.den-mother', 'fallout.den-mother.healing-saliva'],
  ['Alpha Male', 'Pack Alpha', 'fallout.class.alpha-male', 'fallout.alpha-male.growl'],
])('legacy %s levels retain their progression and ability IDs', (oldName, name, id, ability) => {
  const data = new Map()
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  const sheet = progressionHero('Deathclaw', [{ id, name: oldName, levels: 2 }], {
    advancementHistory: [{ level: 2, className: oldName, classLevel: 2 }],
  })
  saveCharacter(storage, sheet)
  const loaded = loadCharacter(storage)
  expect(loaded.classes).toEqual([{ id, name, levels: 2 }])
  expect(loaded.advancementHistory[0].className).toBe(name)
  expect(falloutActivations(loaded).map(item => item.id)).toContain(ability)
  expect(progressionState(loaded, catalog('Deathclaw')).options.find(o => o.hero.id === id).continuing).toBe(true)
})
