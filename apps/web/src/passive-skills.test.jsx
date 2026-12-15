// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { levelUp } from '../../../packages/rules/level-up.js'
import { passiveSkillEffects } from '../../../packages/rules/passive-skills.js'
import { activationCheck } from './ability-activation.js'
import { buildCharacter, creationContext, initialDraft } from './character-creation.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { skillOptions } from './skill-options.js'
import { skillTotals } from './skill-totals.js'
import { click, render } from './test-dom.js'
import { QuickSkills } from './views/quick-skills.jsx'
import { Skills } from './views/skills.jsx'

const row = (character, name) => characterSkills(character).find(skill => skill.name === name)
const totals = (character, name) => skillTotals(character, row(character, name))

test('creation preview, rolled checks and saved totals agree without changing required ranks (Core PDF pp. 30, 80, 86, 89)', () => {
  const draft = { ...initialDraft, name: 'Ash', className: 'Dedicated', background: 'Wastelander',
    talent: 'Healing Knack', featOne: 'Alertness', featTwo: 'Medical Expert',
    method: 'rolled', rolled: { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 },
    ranks: { 'core.skill.treat-injury': 3 } }
  const context = creationContext(draft)
  const { options } = skillOptions(draft, context)
  const preview = name => Object.fromEntries(options.find(s => s.name === name).details)['Check before equipment']
  expect(preview('Spot')).toContain('+3 · Ranks +0 · WIS modifier +1 · Alertness +2')
  expect(preview('Treat Injury')).toContain('+8 · Ranks +3 · WIS modifier +1 · Medical Expert +2 · Healing Knack +2')
  const before = buildCharacter(draft, context)
  expect(totals(before, 'Treat Injury').check.total).toBe('+8')
  saveCharacter(localStorage, before)
  const sheet = loadCharacter(localStorage)
  expect(activationCheck(sheet, { skill: 'treat-injury' }).modifier).toBe(8)
  expect(row(sheet, 'Treat Injury').ranks).toBe(3)
  expect(totals(sheet, 'Spot').check.total).toBe('+3')
  const surgical = { ...draft, featTwo: 'Surgery' }
  expect(skillOptions(surgical, creationContext(surgical)).featWarnings[0]).toContain('4 Treat Injury ranks')
})

test('level-up awards apply to untrained skills once, without writing new manual bonuses', () => {
  const draft = { ...initialDraft, name: 'Ash', className: 'Strong', background: 'Wastelander', talent: 'Extreme Effort',
    buy: { STR: 14, DEX: 14, CON: 14, INT: 14, WIS: 12, CHA: 10 } }
  const hero = buildCharacter(draft, creationContext(draft))
  const advance = (character, xp, picks) => levelUp({ ...character, xp }, progressionCatalog(character),
    { classId: 'core.class.tough-hero', hpRoll: 3, ...picks })
  const first = advance(hero, 1000, { purchases: { 'core.skill.climb': 5 }, talent: { id: 'core.talent.robust' } })
  const second = advance(first.character, 3000, { purchases: { 'core.skill.concentration': 5 },
    bonus: { id: 'core.feat.toughness' }, general: { id: 'core.feat.alertness' } })
  expect(second.errors).toEqual([])
  expect(totals(first.character, 'Listen').check.total).toBe('+1')
  expect(totals(second.character, 'Listen').check.total).toBe('+3')
  saveCharacter(localStorage, second.character)
  expect(totals(loadCharacter(localStorage), 'Listen').check.total).toBe('+3')
})

test('saved inline and structured specializations handle repeated, distinct choices (Core PDF pp. 81–83)', () => {
  const actor = { ...sampleCharacter, feats: [
    { name: 'Builder (Craft Chemical, Craft Electronic)' },
    { name: 'Builder', option: 'Craft Structural, Craft Mechanical' },
    { name: 'Creative (Perform String instruments, Perform Stand up)' },
    { name: 'Educated', option: 'Knowledge Earth and life sciences, Knowledge Technology' },
    { name: 'Educated (Knowledge History, Knowledge Business)' },
    { name: 'Ranger' },
  ] }
  const effects = name => passiveSkillEffects(actor, { name }).map(row => [row.source, row.amount])
  expect(effects('Craft (chemical)')).toEqual([['Builder', 2]])
  expect(effects('Craft (mechanical)')).toEqual([['Builder', 2]])
  expect(effects('Craft (writing)')).toEqual([])
  expect(effects('Perform (stringed instruments)')).toEqual([['Creative', 2]])
  expect(effects('Perform (stand-up)')).toEqual([['Creative', 2]])
  expect(effects('Knowledge (earth and life sciences)')).toEqual([['Ranger', 2], ['Educated', 2]])
  expect(effects('Knowledge (history)')).toEqual([['Educated', 2]])
  expect(row(actor, 'Craft (chemical)')).toBeUndefined()
})

test('legacy named modifiers retain other adjustments and do not duplicate passive amounts', () => {
  const hero = { ...sampleCharacter, classes: [{ name: 'Smart', levels: 3 }],
    talents: [{ name: 'Savant', option: 'Search' }, { name: 'Skill Emphasis', option: 'Search' }],
    feats: [{ name: 'Meticulous' }, { name: 'Windfall', details: [['Source', 'Starting feat, Starting feat']] }],
    skillModifiers: {
      'core.skill.search': [{ source: 'Savant', amount: 3 }, { source: 'Weather', amount: -1 },
        { source: 'meticulous', amount: 2 }],
      'core.skill.profession': [{ source: 'Windfall', amount: 1 }],
    } }
  const before = structuredClone(hero)
  expect(totals(hero, 'Search').check.total).toBe('+13')
  expect(totals(hero, 'Profession').check.total).toBe('+2')
  const conditions = ['Meticulous', 'Field notes'].map(name => ({ name, kind: 'custom',
    effects: [{ target: 'skill.search.check', op: 'add', value: 2 }] }))
  expect(totals({ ...hero, skillModifiers: {}, conditions }, 'Search').check.total).toBe('+16')
  expect(hero).toEqual(before)
})

test('Quick Skills and Skills use the same perks, mastery and automatic check rows (Fallout PDF pp. 18–22, Core p. 30)', () => {
  const hero = { ...sampleCharacter, feats: [{ name: 'Medic!' }, { name: 'Thief' }, { name: 'Negotiator' }],
    talents: [{ name: 'Healing Knack' }, { name: 'Cool Under Pressure', option: 'Treat Injury, Listen' },
      { name: 'Wheel and Deal 2' }] }
  const onRoll = vi.fn()
  const root = render(<Skills character={hero} query="Treat Injury" onRoll={onRoll} />)
  expect(root.textContent).toMatch(/Take 10 under stress\s*14/)
  click(root.querySelector('[aria-label="Roll Treat Injury"]'))
  const full = onRoll.mock.calls[0][0]
  expect(full.rows).toContainEqual(['Healing Knack', 2])
  expect(full.rows).toContainEqual(['Medic!', 2])
  render(<QuickSkills character={hero} favoriteSkills={['Treat Injury']} onRoll={onRoll} />)
  click(root.querySelector('[aria-label="Roll Treat Injury"]'))
  expect(onRoll.mock.calls[1][0]).toEqual(full)
  expect(totals(hero, 'Barter').check.total).toBe('+3')
})

test('Jack of All Trades opens checks but preserves ranks and origin bans (Future PDF p. 13)', () => {
  const hero = { ...sampleCharacter, feats: [{ name: 'Jack of All Trades' }, { name: 'Master Thief' }, { name: 'Thief' }] }
  expect(row(hero, 'Pilot')).toMatchObject({ ranks: 0, untrainedUse: 'Jack of All Trades' })
  expect(row({ ...hero, species: 'Deathclaw' }, 'Pilot')).toBeUndefined()
  expect(totals(hero, 'Disable Device').check.total).toBe('+7')
  const root = render(<Skills character={hero} onRoll={vi.fn()} />)
  expect(root.querySelector('[aria-label="Roll Sleight of Hand"]')).toBeTruthy()
  expect(root.querySelector('[aria-label="Roll Repair"]')).toBeTruthy()
})
