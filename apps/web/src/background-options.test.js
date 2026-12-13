import { expect, test } from 'vitest'
import { backgroundOptions } from './background-options.js'
import { initialDraft, creationContext } from './character-creation.js'

const options = backgroundOptions()
const details = name => Object.fromEntries(options.find(option => option.name === name).details)

test('the six available backgrounds match the grants in the creation wizard', () => {
  expect(options).toHaveLength(6)
  for (const option of options) {
    const { name, id, status, source, summary } = option
    expect(status).toBe('available')
    expect(id).toMatch(/^fallout\.trait\.background-/)
    expect(source).toMatch(/^Fallout d20 Rules.pdf · PDF 1[12]/)
    expect(details(name)['Starting equipment']).toContain('Starting Gear')
    const context = creationContext({ ...initialDraft, background: name, reaverSkill: 'Repair' })
    const skill = context.purchases.find(item => item.grantedRanks)
    if (name === 'Paramilitary') expect(context.feats).toContainEqual([summary, name])
    else if (name === 'Reaver') {
      expect(skill).toMatchObject({ name: 'Repair', grantedRanks: 3 })
      expect(summary).toContain('3 ranks in one Intelligence skill')
    } else expect(summary).toContain(skill.grantedRanks + ' ' + skill.name + ' ranks')
  }
})

test('Fallout PDF pp. 11–12 distinguish temporary exclusions from lasting restrictions', () => {
  const wastelander = details('Wastelander')
  expect(options.find(item => item.name === 'Wastelander')).toMatchObject({
    id: 'fallout.trait.background-wastelander', summary: '3 Survival ranks · Scavengers and settlers',
  })
  expect(wastelander['Barred occupations']).toBe('Emergency Services')
  expect(wastelander['Skills barred at first level only']).toBe('Computer Use, Drive, Pilot, Swim')
  expect(wastelander['Skills barred permanently']).toBe('Knowledge (arcane lore)')
  expect(wastelander['Feats barred permanently']).toBe('Windfall')
  expect(wastelander['Feats barred at first level only']).not.toContain('Windfall')
  expect(details('Vault Dweller')['Feats barred at first level only']).toContain('Windfall')
  expect(details('Reaver')['Always cross-class']).toBe('Handle Animal')
})

test('Tribal inherits restrictions but replaces the Beastlord grant and companion (FALLOUT-12)', () => {
  const beastlord = details('Beastlord')
  const tribal = details('Tribal')
  expect(beastlord['Starting benefit']).toBe('3 Handle Animal ranks')
  expect(beastlord['Animal companion']).toContain('Hit Dice')
  expect(tribal['Starting benefit']).toBe('3 Survival ranks')
  expect(tribal['Home territory']).toContain('No animal companion')
  expect(tribal['Animal companion']).toBeUndefined()
  expect(tribal['Eligible occupations']).toBe('Religious or Rural')
  expect(tribal['Skills barred at first level only']).toBe(beastlord['Skills barred at first level only'])
  expect(options.find(item => item.name === 'Tribal').source).toContain('12, 13 · FALLOUT-12')
})
