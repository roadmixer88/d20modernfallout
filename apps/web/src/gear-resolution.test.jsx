// @vitest-environment jsdom
import React, { act } from 'react'
import { test, expect, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { render, click, changeValue } from './test-dom.js'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { loadEquipmentCatalog } from '../../../packages/compendium/equipment-catalog.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { levelAwards } from '../../../packages/rules/level-awards.js'
import { armorSkillRules } from './skill-totals.js'
import { equipmentLoadout } from './equipment.js'
import { startingFeatProblem } from '../../../packages/rules/starting-feats.js'
import { creationContext, initialDraft } from './character-creation.js'
import { resolvePrototype } from '../../../packages/rules/prototype-gear.js'
import { inventoryActions } from './inventory-actions.js'
import { savingThrow } from '../../../packages/rules/character-totals.js'

const catalog = loadEquipmentCatalog().items
const hero = { ...sampleCharacter, created: true, id: 'equipment', species: 'Human', feats: [], armor: [], inventory: [], attacks: [] }
function row(name, fields = {}) {
  const record = catalog.find(item => item.name === name)
  return { catalogId: record.id, id: record.id.replaceAll('.', '-'), name, quantity: 1, stockUnit: record.stockUnit,
    weight: record.weightLb + ' lb', ...fields }
}
const saved = () => loadCharacter(localStorage)
const button = (root, label) => [...root.querySelectorAll('button')].find(b => b.textContent === label)
async function gear(key = 'hero') {
  const sheet = render(<CharacterSheet key={key} loadCatalog={async () => catalog} />)
  await act(async () => button(sheet.querySelector('.tabs'), 'Gear').click())
  return sheet
}

test('FUTURE-27 and FUTURE-28 resolve a shared burst and separate shutdown from damage across reload', async () => {
  const rifle = row('Gauss rifle (Future Tech)', { loaded: 4, capacity: 20 })
  const grenade = row('Plasma grenade (Future Tech)')
  saveCharacter(localStorage, { ...hero, inventory: [rifle, grenade, row('Plasma grenade')] })
  const sheet = await gear()
  const gun = () => sheet.querySelector('#gear-row-' + rifle.id)
  const fire = (target, save) => {
    changeValue(gun().querySelector('select'), target)
    if (save) changeValue(gun().querySelectorAll('select')[1], save)
    click(button(gun(), 'Resolve Gauss shot'))
  }
  const random = vi.spyOn(Math, 'random').mockReturnValue(.5)
  try {
    fire('robot', 'passed')
    expect(gun().textContent).toContain('16 damage. Target remains operational.')
    fire('mecha', 'failed')
    expect(gun().textContent).toContain('16 damage. Target shuts down for 2 rounds.')
    fire('armor', 'failed')
    expect(gun().textContent).toContain('8 damage. Powered armor shuts down for 2 rounds.')
    expect([...sheet.querySelectorAll('button')].filter(b => b.textContent === 'Spend grenade and roll burst')).toHaveLength(1)
    click(button(sheet, 'Spend grenade and roll burst'))
    expect(sheet.querySelector('#gear-row-' + grenade.id).textContent).toContain('32 energy damage. Each target that saves takes 16.')
    await gear('reload')
    expect(saved().inventory.map(item => item.quantity)).toEqual([1, 0, 1])
    expect(saved().inventory[0].loaded).toBe(1)
    expect(button(sheet, 'Spend grenade and roll burst').disabled).toBe(true)
    fire('miss')
    expect(saved().inventory[0].loaded).toBe(0)
    expect(gun().textContent).toContain('Record loaded rounds')
  } finally { random.mockRestore() }
})

test('Armor supply bands and matching helmets persist per suit (Fallout pp. 73–75)', async () => {
  const names = ['Metal Armor', 'Combat Armor', 'Environmental Armor', 'Tesla Armor', 'Power Armor']
  const inventory = names.map(name => row(name))
  saveCharacter(localStorage, { ...hero, inventory })
  const sheet = await gear()
  const suit = index => sheet.querySelector('#gear-row-' + inventory[index].id)
  const expectations = ['less common', 'Specialist dealers', 'emergency-service', 'rare research', 'suitable facilities']
  expectations.forEach((text, index) => expect(suit(index).textContent).toContain(text))
  click(suit(2).querySelector('input[type=checkbox]'))
  click(sheet.querySelector('[aria-label="Equip Environmental Armor"]'))
  await gear('reload')
  expect(equipmentLoadout(saved()).activeArmor).toMatchObject({ matchingHelmet: true, helmetBonus: 6, avoidance: 60 })
  expect(suit(4).querySelector('input[type=checkbox]').checked).toBe(false)
  click(suit(4).querySelector('input[type=checkbox]'))
  click(sheet.querySelector('[aria-label="Equip Power Armor"]'))
  await gear('again')
  const activeArmor = equipmentLoadout(saved()).activeArmor
  expect(activeArmor).toMatchObject({ matchingHelmet: true, helmetBonus: 5 })
  for (const against of ['radiation', 'airborne', 'disease', 'poison']) {
    const base = savingThrow(saved(), 'Fortitude', { against }).modifier
    const expected = ['radiation', 'airborne'].includes(against) ? 5 : 0
    expect(savingThrow(saved(), 'Fortitude', { against, activeArmor }).modifier).toBe(base + expected)
  }
})

const proficiency = weight => ({ name: 'Armor Proficiency (' + weight + ')', id: 'core.feat.armor-proficiency-' + weight })

test.each([false, true])('Core pp. 80–81 and CORE-10 armor Defense and skill penalties after equipping with proficiency %s', async proficient => {
  const feats = proficient ? ['light', 'medium'].map(proficiency) : []
  saveCharacter(localStorage, { ...hero, feats, inventory: [row('Combat Armor')] })
  const sheet = await gear()
  click(sheet.querySelector('[aria-label="Equip Combat Armor"]'))
  const armor = equipmentLoadout(saved()).activeArmor
  expect(armor.equipmentBonus).toBe(proficient ? 6 : 2)
  const skills = characterSkills(saved())
  const affected = skills.filter(skill => armorSkillRules(skill, armor).modifiers.length)
  expect(affected.map(skill => skill.name).sort()).toEqual(proficient ? [] :
    ['Balance', 'Climb', 'Escape Artist', 'Hide', 'Jump', 'Move Silently', 'Sleight of Hand', 'Tumble'])
  const ride = armorSkillRules(skills.find(skill => skill.name === 'Ride'), armor)
  expect(ride.fastMountPenalty).toBe(proficient ? 0 : -2)
})

test.each([['medium', 'heavy', false], ['light', 'heavy', false], ['light', 'medium', true]])(
  'Core pp. 80–81 creation rejects missing prerequisite armor proficiencies for %s and %s', (first, second, valid) => {
    const draft = { ...initialDraft, className: 'Strong', talent: 'Extreme Effort',
      featOne: proficiency(first).name, featTwo: proficiency(second).name }
    const context = creationContext(draft)
    const problem = startingFeatProblem({ feats: context.feats, occupation: context.occupation?.name,
      featAllowed: context.featAllowed, slotCount: 2, character: { species: draft.species, className: draft.className,
        stats: context.stats, purchases: context.purchases } })
    expect(!problem).toBe(valid)
    if (valid) expect(startingFeatProblem({ feats: [...context.feats, [proficiency('heavy').name, 'Starting feat']],
      featAllowed: context.featAllowed, slotCount: 3, character: { species: draft.species, className: draft.className,
        stats: context.stats, purchases: context.purchases } })).toBe('')
  })

test('FUTURE-27 stored gear, Total Defense and overload block spending. A disabled attack costs one HP.', () => {
  const grenade = row('Plasma grenade (Future Tech)')
  const recordRoll = vi.fn(() => 31)
  const persist = vi.fn(() => 'Saved.')
  const use = change => inventoryActions({ character: { ...hero, inventory: [grenade], ...change }, recordRoll, persist })
    .usePrototype(resolvePrototype, grenade.id)
  expect(use({ inventory: [{ ...grenade, carryStatus: 'stored' }] }).ok).toBe(false)
  expect(use({ conditions: [{ kind: 'ability', sourceId: 'core.total-defense' }] }).ok).toBe(false)
  expect(use({ inventory: [grenade, { name: 'Scrap', weight: '300 lb' }] }).ok).toBe(false)
  expect(recordRoll).not.toHaveBeenCalled()
  expect(persist).not.toHaveBeenCalled()
  expect(use({ hp: 0 }).message).toContain('takes 15')
  expect(persist.mock.calls[0][0]).toMatchObject({ hp: -1, inventory: [{ quantity: 0 }] })
})

test.each([[], ['light'], ['medium'], ['light', 'medium']].map(weights => [weights]))(
  'FUTURE-95 Soldier powered armor award checks both prerequisites with %j', weights => {
    const feats = weights.map(proficiency)
    const soldier = progressionCatalog(hero, listCampaignRules()).classes.find(c => c.name === 'Soldier')
    const state = { held: [], next: { level: 8, featNumbers: [], classSkillMaxRanks: 11 } }
    const option = { hero: soldier, row: { feature: 'Bonus feat' }, projected: { attack: 5 } }
    const bonus = { id: 'fallout.feat.armor-proficiency-powered', confirmed: true }
    const result = levelAwards({ ...hero, feats }, state, option, { bonus })
    expect(result.errors.length === 0).toBe(weights.length === 2)
    if (weights.length === 2) {
      expect(result.feats.at(-1).name).toBe('Armor Proficiency (powered)')
      const suit = row('Power Armor')
      saveCharacter(localStorage, { ...hero, feats: result.feats, inventory: [suit], equipped: { armorId: suit.id } })
      expect(equipmentLoadout(saved()).activeArmor).toMatchObject({ proficient: true, strengthScoreBonus: 4, attackPenalty: 0 })
    }
  })
