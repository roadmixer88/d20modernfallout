import { expect, test } from 'vitest'
import { creationContext, initialDraft, stepProblem } from './character-creation.js'
import { backgroundChange } from './species-change.js'

// Fallout d20 Rules PDF pp. 11–13, including the Tribal grant in FALLOUT-12.
const hero = {
  ...initialDraft, background: 'Wastelander', age: '25', className: 'Strong', talent: 'Extreme Effort',
  method: 'rolled', rolled: { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 },
  occupation: 'Military', occupationSkills: ['Climb', 'Demolitions'], occupationFeat: 'Brawl',
  ranks: { 'core.skill.jump': 4, 'core.skill.demolitions': 4 }, startingGear: { packageName: 'Wastelander' },
}
const preview = (draft, name) => backgroundChange(draft, creationContext(draft), name)

test('the first choice is quiet and non-Human backgrounds remain dormant', () => {
  expect(preview(initialDraft, 'Wastelander')).toEqual({ previous: null, proposed: null, warnings: [] })
  expect(preview(hero, 'Wastelander').warnings).toEqual([])
  expect(preview({ ...hero, species: 'Ghoul' }, 'Vault Dweller').warnings).toEqual([])
})

test('a partial occupation change names the lost skill, ranks and package and restores them on return', () => {
  const original = structuredClone(hero)
  const { previous, proposed, warnings } = preview(hero, 'Vault Dweller')
  const text = warnings.join(' ')
  expect(proposed.skillPoints).toBe(previous.skillPoints)
  for (const detail of ['Military remains eligible', '1 of 2 selected', 'Inactive occupation skills · Demolitions',
    'Unavailable purchased ranks · Demolitions (4)', 'Lose · Survival +3 ranks', 'Gain · Computer Use +3 ranks',
    'Wastelander starting package', 'apply the Vault Dweller package']) {
    expect(text).toContain(detail)
  }
  expect(text).not.toMatch(/Climb|Brawl/)
  const vault = { ...hero, background: 'Vault Dweller' }
  expect(stepProblem(3, vault, creationContext(vault))).toContain('2 distinct eligible occupation skills')
  const restored = preview(vault, 'Wastelander')
  expect(restored.proposed).toEqual(previous)
  expect(restored.warnings.join(' ')).toContain('Restored purchased ranks · Demolitions (4)')
  expect(restored.warnings.join(' ')).toContain('Restored · Wastelander starting package')
  expect(hero).toEqual(original)
})

test('a grant can lower the purchase limit without changing class skill status', () => {
  const draft = { ...hero, background: 'Reaver', reaverSkill: 'Repair', ranks: { 'core.skill.computer-use': 2 } }
  const text = preview(draft, 'Vault Dweller').warnings.join(' ')
  expect(text).toContain('Computer Use · 2 purchased, maximum 0 after grants. Reduce purchased ranks.')
  expect(text).not.toContain('Rank cost')
})

test('Reaver requests a pending skill and reuses a previous eligible choice', () => {
  expect(preview(initialDraft, 'Reaver').warnings.join(' ')).toContain('Choose an Intelligence skill')
  const text = preview({ ...hero, reaverSkill: 'Repair' }, 'Reaver').warnings.join(' ')
  expect(text).toContain('Gain · Repair +3 ranks')
  expect(text).not.toContain('Choose an Intelligence skill')
})

test('the Paramilitary grant can duplicate a starting feat or displace an occupation feat', () => {
  const feat = 'Personal Firearms Proficiency'
  const duplicate = preview({ ...hero, featOne: feat }, 'Paramilitary').warnings.join(' ')
  expect(duplicate).toContain('Personal Firearms Proficiency · Already granted')
  const displaced = preview({ ...hero, occupationFeat: feat }, 'Paramilitary').warnings.join(' ')
  expect(displaced).toContain('Choose a replacement for Personal Firearms Proficiency in Military')
  expect(displaced).toContain('Gain · Personal Firearms Proficiency (Paramilitary)')
})

test('Tribal inherits Beastlord occupation limits but replaces the Handle Animal grant', () => {
  expect(preview(hero, 'Tribal').warnings.join(' ')).toContain('Military occupation')
  const text = preview({ ...hero, background: 'Beastlord' }, 'Tribal').warnings.join(' ')
  expect(text).toContain('Lose · Handle Animal +3 ranks')
  expect(text).toContain('Gain · Survival +3 ranks')
  expect(text).not.toContain('Military')
})
