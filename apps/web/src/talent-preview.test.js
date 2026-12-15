import { expect, test } from 'vitest'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { progressionState } from '../../../packages/rules/advancement.js'
import { previewTalents } from '../../../packages/rules/talent-preview.js'
import { sampleCharacter } from './sample.js'

const published = listCampaignRules()
const catalog = progressionCatalog(sampleCharacter, published)
const basic = catalog.classes.filter(hero => hero.basic)

function preview(name, talents = [], changes = {}) {
  const sheet = { ...sampleCharacter, level: 2, classes: [{ name, levels: 2 }],
    talents: talents.map(item => typeof item === 'string' ? { name: item } : item), ...changes }
  const state = progressionState(sheet, catalog)
  const option = state.options.find(item => item.hero.name === name)
  const result = previewTalents(sheet, state, option)
  return talent => result.find(item => item.name === talent)
}

test('every published talent belongs to one basic class and only appears on its talent rows', () => {
  const records = published.filter(r => r.kind === 'talent')
  const ids = []
  let awards = 0
  expect(basic.map(hero => hero.advancement.talents.length)).toEqual([12, 11, 15, 8, 13, 12])
  for (const hero of catalog.classes) {
    for (const { featureChoice: feature, level } of hero.progression.rows) {
      const options = previewTalents(sampleCharacter, { held: [] }, { hero, row: { feature } })
      if (!hero.basic || level % 2 === 0) {
        expect(options).toBeNull()
        continue
      }
      awards++
      expect(options).toHaveLength(hero.advancement.talents.length)
      for (const option of options) {
        if (level === 1) ids.push(option.id)
        expect(option.reviewKind).not.toBe('implementation')
        expect(option.tree).toBeTruthy()
        const record = records.find(r => r.id === option.id)
        expect(option.benefit).toBe(record.description)
        expect(option.source).toContain('PDF ' + record.source.pdfPages.join(', '))
      }
    }
  }
  expect(awards).toBe(30)
  expect(ids.sort()).toEqual(records.map(r => r.id).sort())
})

test('matches saved names and IDs, and explains only the missing prerequisites', () => {
  const strong = preview('Strong', [{ id: 'core.talent.extreme-effort' }, 'Big Bully 1'])
  expect(strong('Extreme Effort').status).toBe('owned')
  expect(strong('Improved Extreme Effort').status).toBe('available')
  expect(strong('Advanced Extreme Effort')).toMatchObject({
    status: 'blocked', requirements: 'Extreme Effort and Improved Extreme Effort', reason: 'Needs Improved Extreme Effort.',
  })
  expect(strong('Big Bully 2').status).toBe('available')
  expect(strong('Big Bully 3').reason).toContain('Big Bully 2')
  expect(strong('Evasion')).toBeUndefined()
})

test('checks alternatives, restricted membership and Infiltrator equivalence', () => {
  expect(preview('Dedicated', ['Skill Emphasis'])('Cool Under Pressure').reason).toContain('Faith or Aware')
  for (const name of ['Faith', 'Aware']) {
    expect(preview('Dedicated', ['Skill Emphasis', name])('Cool Under Pressure').status).toBe('available')
  }
  expect(preview('Dedicated')('Hellfire and Brimstone 1').reviewKind).toBe('character')
  expect(preview('Tough', ['Tough SOB 1'])('Damage Reduction 1/—').status).toBe('blocked')
  expect(preview('Tough', ['Robust'])('Damage Reduction 1/—').status).toBe('available')
  expect(preview('Fast')('Opportunist').status).toBe('blocked')
  const fast = preview('Fast', [], { level: 4, classes: [{ name: 'Infiltrator', levels: 4 }] })
  expect(fast('Opportunist').status).toBe('available')
  expect(fast('Evasion').status).toBe('available')
})

test('FUTURE-93 counts Ruins Explorer 8 as Evasion for prerequisites only', () => {
  const explorer = (name, level) => preview('Fast', [], { level, classes: [{ name, levels: level }] })
  expect(explorer('Ruins Explorer', 7)('Opportunist').status).toBe('blocked')
  expect(explorer('Expedition Explorer', 8)('Opportunist').status).toBe('blocked')
  const fast = explorer('Ruins Explorer', 8)
  expect(fast('Opportunist')).toMatchObject({ status: 'available', requirements: expect.stringContaining('FUTURE-93') })
  expect(fast('Uncanny Dodge 1').status).toBe('available')
  expect(fast('Evasion').status).toBe('available')
  expect(published.find(r => r.id === 'future.rule.explorer-evasion').rulings).toContain('FUTURE-93')
})

test('repeatable talents and purchased language ranks respect saved data', () => {
  const smart = preview('Smart', [{ name: 'Savant', option: 'Search' }])
  expect(smart('Savant')).toMatchObject({ status: 'available', reason: expect.stringContaining('Search') })
  expect(smart('Plan').status).toBe('available')
  expect(preview('Smart', ['Savant'])('Savant').status).toBe('review')
  expect(preview('Dedicated', ['Empathy', 'Improved Aid Another'])('Improved Aid Another').status).toBe('available')
  expect(preview('Charismatic', ['Fast-Talk', 'Dazzle'])('Dazzle').status).toBe('available')
  const linguist = (speech, literacy) => preview('Smart', [], { skills: [
    { id: 'core.skill.speak-language', purchasedRanks: speech, grantedRanks: 1, ranks: speech + 1 },
    { id: 'core.skill.read-write-language', purchasedRanks: literacy },
  ] })('Linguist')
  expect(linguist(0, 2).status).toBe('blocked')
  expect(linguist(1, 0).status).toBe('available')
  expect(linguist(0, 3)).toMatchObject({ status: 'available', source: expect.stringContaining('CORE-05') })
})
