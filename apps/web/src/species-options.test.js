import { expect, test } from 'vitest'
import { startingBackgrounds, startingSpecies } from '../../../packages/compendium/character-creation.js'
import { speciesOptions } from './species-options.js'

const options = speciesOptions()
const details = name => Object.fromEntries(options.find(option => option.name === name).details)

test('all four playable species expose sourced level-one comparisons before any scores are entered', () => {
  expect(options).toHaveLength(4)
  const levels = { Human: 1, Ghoul: 1, Deathclaw: 4, 'Super Mutant': 3 }
  for (const species of startingSpecies) {
    const row = options.find(option => option.id === species.id)
    expect(row.status).toBe('available')
    expect(row.summary).toContain('Effective level ' + levels[species.name])
    expect(row.source).toContain(species.sourcePdf)
    expect(row.source).toContain(species.source.pdfPages.join(', '))
    expect(details(species.name)['Starting equipment']).toBeTruthy()
  }
  for (const choice of startingBackgrounds) expect(details('Human')['Human background']).toContain(choice.name)
})

test('Ghoul details distinguish conditional saves and partial immunity from permanent changes', () => {
  const ghoul = details('Ghoul')
  expect(ghoul['Ability adjustments']).toBe('STR −2 · DEX −2 · INT +2 · WIS +2')
  expect(ghoul['Bonus feat']).toBe('Toughness')
  expect(ghoul.Fortitude).toBe('+10 against radiation · +5 against electrical damage')
  expect(ghoul.Immunity).toContain('mild, low and moderate')
  expect(ghoul.Restrictions).toContain('Knowledge (arcane lore)')
})

test('large species show size effects, special rolls and the campaign Deathclaw feat ruling', () => {
  const mutant = details('Super Mutant')
  expect(mutant.Intelligence).toContain('species roll')
  expect(mutant['Starting restrictions']).toContain('Athlete')
  expect(mutant['Size and speed']).toContain('Reach 10 ft.')
  expect(mutant['Size modifiers']).toContain('Defense −1')
  const claw = details('Deathclaw')
  expect(claw['Defense and health']).toContain('Natural armor +3 · d10')
  expect(claw['Starting equipment']).toContain('Carrying harness')
  expect(options.find(option => option.name === 'Deathclaw').summary).toContain('No occupation · Toughness · 2 feat choices')
})
