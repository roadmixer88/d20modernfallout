// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { previewLevel, progressionState } from '../../../packages/rules/advancement.js'
import { levelUp } from '../../../packages/rules/level-up.js'
import { savingThrow } from '../../../packages/rules/character-totals.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { activateAbility, availableAbilities } from '../../../packages/rules/activations.js'
import { characterSkills } from '../../../packages/compendium/skills.js'
import { buildCharacter, creationContext, initialDraft } from './character-creation.js'
import { loadCharacter, saveCharacter, savedCharacters } from './character-storage.js'
import { CharacterSheet } from './pages/character-sheet.jsx'
import { skillOptions } from './skill-options.js'
import { skillTotals } from './skill-totals.js'
import { render, click } from './test-dom.js'

const base = { ...initialDraft, name: 'Jess', className: 'Strong', background: 'Reaver',
  talent: 'Extreme Effort', wealthRoll: '8', method: 'rolled',
  rolled: { STR: 14, DEX: 14, CON: 14, INT: 14, WIS: 12, CHA: 10 } }
function create(featOne, featTwo, changes = {}) {
  const draft = { ...base, featOne, featTwo, ...changes }
  return buildCharacter(draft, creationContext(draft))
}
const stat = (hero, name) => hero.saves.find(row => row[0] === name)[1]
const reload = hero => {
  saveCharacter(localStorage, hero)
  return loadCharacter(localStorage)
}

test('starting feats affect creation, Overview rolls, and repeated loads once (Core pp. 85–88)', () => {
  const hero = create('Great Fortitude', 'Lightning Reflexes')
  expect(stat(hero, 'Fortitude')).toBe('+5')
  expect(stat(hero, 'Reflex')).toBe('+4')
  const restored = reload(reload(hero))
  expect(savingThrow(restored, 'Fortitude').modifier).toBe(5)
  expect(savingThrow(restored, 'Reflex').modifier).toBe(4)
  const root = render(<CharacterSheet loadCatalog={async () => []} />)
  click(root.querySelector('[aria-label="Roll Fortitude"]'))
  expect(root.querySelector('.roll-entry').textContent).toContain('Great Fortitude')
  expect(stat(create('Iron Will', 'Renown'), 'Will')).toBe('+3')
  expect(stat(create('Iron Will', 'Renown'), 'Reputation')).toBe('+3')
  expect(stat(create('Low Profile', 'Alertness'), 'Reputation')).toBe('−3')
})

test('Windfall copies and starting Profession are distinct from ranks and unrecorded Wealth (Core pp. 90, 92)', () => {
  const hero = reload(create('Windfall', 'Windfall', { ranks: { 'core.skill.profession': 1 } }))
  expect(stat(hero, 'Wealth')).toBe('+15')
  const profession = characterSkills(hero).find(s => s.name === 'Profession')
  expect(profession.ranks).toBe(1)
  expect(skillTotals(hero, profession).check.total).toBe('+4')
  expect(stat(create('Windfall', 'Alertness', { wealthRoll: '' }), 'Wealth')).toBeNull()
})

test('old saves credit only missing starting sources and retain non-feat adjustments', () => {
  const old = create('Windfall', 'Great Fortitude')
  delete old.passiveVersion
  old.level = 3
  old.feats.push({ name: 'Windfall', details: [['Source', 'General feat · Level 3']] },
    { name: 'Iron Will', details: [['Source', 'General feat · Level 3']] })
  old.saves = [['Wealth', '+11'], ['Fortitude', '+3'], ['Will', '+3']]
  old.conditions = [{ name: 'Great Fortitude', kind: 'custom', effects: [
    { target: 'save.fortitude', op: 'add', value: 2 }] }]
  const restored = reload(old)
  expect(stat(restored, 'Wealth')).toBe('+14')
  expect(stat(restored, 'Will')).toBe('+3')
  expect(savingThrow(restored, 'Fortitude').modifier).toBe(5)
  expect(savedCharacters(localStorage)[0].saves).toEqual(restored.saves)
  expect(reload(restored).saves).toEqual(restored.saves)
  old.saves[1] = ['Fortitude', '+6', [['Great Fortitude', '+2'], ['Personal', '+4']]]
  expect(stat(reload(old), 'Fortitude')).toBe('+6')
})

test('new level awards stack with prior sources without reapplying creation bonuses', () => {
  const hero = create('Great Fortitude', 'Alertness', { background: 'Wastelander', wealthRoll: '' })
  const promote = (sheet, xp, choices) => levelUp({ ...sheet, xp }, progressionCatalog(sheet), {
    classId: 'core.class.tough-hero', hpRoll: 3, ...choices })
  const first = promote(hero, 1000, { talent: { id: 'core.talent.robust' }, purchases: { 'core.skill.climb': 5 } })
  expect(first.errors).toEqual([])
  const second = promote(first.character, 3000, { bonus: { id: 'core.feat.toughness' },
    general: { id: 'core.feat.iron-will' }, purchases: { 'core.skill.concentration': 5 } })
  expect(second.errors).toEqual([])
  const final = reload(second.character)
  expect(savingThrow(final, 'Will').rows).toContainEqual(['Iron Will', 2])
  expect(savingThrow(final, 'Fortitude').rows.filter(([key]) => key === 'Great Fortitude')).toHaveLength(1)
  expect(reload(final).saves).toEqual(final.saves)
})

test('Brutish Hulk doubles only the rolled die in preview and award (Fallout p. 17)', () => {
  const hero = { ...create('Brutish Hulk', 'Alertness', {
    wealthRoll: '', species: 'Deathclaw', background: '', rolled: { ...base.rolled, CON: 12 },
  }), xp: 10000 }
  const catalog = progressionCatalog(hero)
  const state = progressionState(hero, catalog)
  const option = state.options.find(o => o.hero.name === 'Tough')
  const { hp, skillPoints } = previewLevel(hero, catalog, state, option)
  expect(hp.min).toBe(4)
  const result = levelUp(hero, catalog, { classId: option.hero.id, hpRoll: 5, talent: { id: 'core.talent.robust' },
    purchases: { 'core.skill.climb': skillPoints } })
  expect(result.errors).toEqual([])
  expect(result.hpGain).toBe(13)
  expect(result.character.advancementHistory[0]).toMatchObject({ hpRoll: 5, hpGain: 13 })
})

test('Living Anatomy grants one free rank after qualification, preserved across reload (Fallout p. 18)', () => {
  const draft = { ...base, featOne: 'Surgery', featTwo: 'Living Anatomy', className: 'Dedicated',
    talent: 'Healing Knack', ranks: { 'core.skill.treat-injury': 4 } }
  const context = creationContext(draft)
  const options = skillOptions(draft, context)
  const preview = options.options.find(s => s.name === 'Treat Injury')
  expect(Object.fromEntries(preview.details)['Check before equipment']).toContain('+8 · Ranks +5')
  const sheet = reload(reload(buildCharacter(draft, context)))
  expect(sheet.skills.find(s => s.name === 'Treat Injury')).toMatchObject({ ranks: 5, purchasedRanks: 4, grantedRanks: 1 })
  expect(context.purchases.find(s => s.name === 'Treat Injury').ranks).toBe(4)
})

test('HP perks use effective maximum, include exactly one fifth and exclude exactly half (Fallout p. 17)', () => {
  const hero = { ...create('Adrenaline Rush', 'Die Hard'), play: [['Max HP', 20]] }
  expect(getAbilityCheck({ ...hero, hp: 10 }, 'STR').effectiveScore).toBe(14)
  expect(getAbilityCheck({ ...hero, hp: 9 }, 'STR').effectiveScore).toBe(15)
  for (const name of ['Will', 'Reflex', 'Fortitude']) {
    const save = hp => savingThrow({ ...hero, hp }, name).modifier
    expect(save(4)).toBe(save(5) + 5)
    expect(save(3)).toBe(save(4))
  }
})

test('Healer substitutes treatment dice and repeat perk activations count merged sources (Fallout pp. 18–20)', () => {
  const actor = create('Healer', 'Surgery')
  const ally = { ...actor, id: 'other', hp: 1 }
  const dice = []
  for (const id of ['core.restore-hp', 'core.surgery']) {
    const result = activateAbility(actor, [ally], { id, targets: ['other'] }, {
      resolveCheck: () => ({ modifier: 5 }), roll: spec => { dice.push(spec.dice); return spec.dice === '1d20' ? 20 : 2 },
    })
    expect(result.error).toBeUndefined()
  }
  expect(dice).toContain('1d8')
  expect(dice).toContain('1d12')
  for (const [name, bonus] of [['Rad Resistance', 2], ['Snake Eater', 4]]) {
    expect(availableAbilities(create(name, name)).find(a => a.name === name).effects[0].value).toBe(bonus)
  }
})
