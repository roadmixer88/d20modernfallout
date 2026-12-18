// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { loadCharacter, saveCharacter, savedCharacters } from '../character-storage.js'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from './test-sheet.jsx'
import { activeAbilities, activateAbility, advanceAbilities } from '../../../../packages/rules/activations.js'
import { conditionRows } from '../../../../packages/rules/conditions.js'
import { applyDamage } from '../../../../packages/rules/damage.js'
import { savingThrow } from '../../../../packages/rules/character-totals.js'

const sheet = key => render(<CharacterSheet key={key} loadCatalog={async () => []} />)
const active = () => activeAbilities(loadCharacter(localStorage))
const button = (root, text) => [...root.querySelectorAll('button')].find(b => b.textContent === text)

function choose(root, id) {
  click(root.querySelector('.situational summary'))
  changeValue(root.querySelector('[aria-label="Situational ability"]'), id)
}

const bonsai = { ...sampleCharacter, created: true, id: 'bonsai', species: 'Ghoul', feats: [{ name: 'Bonsai' }] }
const harvest = 'fallout.perk.bonsai'

test('FALLOUT-36 Bonsai waits seven days from acquisition and produces one 1d4 roll each week (Fallout p. 17)', () => {
  const roll = vi.fn(() => 3)
  const pick = hero => activateAbility(hero, [], { id: harvest }, { roll })
  const advance = (hero, type) => advanceAbilities(hero, { type }, roll).updated
  let hero = advance(advance(bonsai, 'round'), 'combat')
  for (let day = 0; day < 7; day++) {
    expect(pick(hero).error).toBeTruthy()
    hero = advance(hero, 'day')
  }
  expect(roll).not.toHaveBeenCalled()
  hero = pick(hero).updated
  expect(roll).toHaveBeenCalledWith({ label: 'Bonsai · Fruit harvested', dice: '1d4' })
  for (let day = 7; day < 14; day++) {
    expect(pick(hero).error).toBeTruthy()
    hero = advance(hero, 'day')
  }
  hero = pick(hero).updated
  expect(roll).toHaveBeenCalledTimes(2)
  hero = pick(advance(hero, 'week')).updated
  expect(pick(hero).error).toBeTruthy()
  expect(roll).toHaveBeenCalledTimes(3)
})

test('FALLOUT-36 legacy multiple trees mature independently on their own seventh day', () => {
  // Standard creation allows one Bonsai. Exercise extra grants on a saved sheet.
  const roll = vi.fn(() => 1)
  let hero = bonsai
  const days = n => {
    for (let i = 0; i < n; i++) hero = advanceAbilities(hero, { type: 'day' }, roll).updated
  }
  const pick = id => activateAbility(hero, [], { id }, { roll })
  const second = harvest + '-2'
  days(3)
  hero = { ...hero, feats: [...hero.feats, { name: 'Bonsai' }] }
  days(4)
  saveCharacter(localStorage, hero)
  hero = loadCharacter(localStorage)
  hero = pick(harvest).updated
  expect(pick(harvest).error).toBeTruthy()
  expect(pick(second).error).toBeTruthy()
  days(3)
  hero = pick(second).updated
  expect(pick(second).error).toBeTruthy()
  expect(pick(harvest).error).toBeTruthy()
  days(4)
  hero = pick(harvest).updated
  expect(pick(second).error).toBeTruthy()
  expect(roll).toHaveBeenCalledTimes(3)
})

test('FALLOUT-36 the sheet starts legacy Bonsai saves at day zero and banks every weekly harvest across reloads', () => {
  saveCharacter(localStorage, { ...bonsai, abilityUses: { ['week:' + harvest]: 1 } })
  const open = key => {
    const root = sheet(key)
    choose(root, harvest)
    return root
  }
  let root = open(1)
  const pick = () => button(root, 'Activate Bonsai')
  expect(pick().disabled).toBe(true)
  expect(root.querySelector('.ability-form').textContent).toContain('7 days')
  click(button(root, 'New day'))
  root = open(2)
  expect(root.querySelector('.ability-form').textContent).toContain('6 days')
  click(button(root, 'New week'))
  click(button(root, 'New week'))
  click(button(root, 'New week'))
  expect(root.querySelector('.ability-form').textContent).toContain('3 harvests available')
  expect(pick().disabled).toBe(false)
  click(pick())
  expect(root.querySelector('.situational [role="status"]').textContent).toMatch(/Fruit harvested [1-4]/)
  root = open(3)
  expect(root.querySelector('.ability-form').textContent).toContain('2 harvests available')
  click(pick())
  expect(root.querySelector('.ability-form').textContent).toContain('1 harvest available')
  click(pick())
  expect(pick().disabled).toBe(true)
  expect(root.querySelector('.ability-form').textContent).toContain('6 days')
})

test.each([1, 2])('Snake Eater ×%i survives unrelated saves and is spent only on poison (Fallout pp. 15, 20)', count => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'snake',
    specialAbilities: [{ name: 'Fast Metabolism' }], feats: Array(count).fill({ name: 'Snake Eater' }) })
  const root = sheet(1)
  choose(root, 'fallout.perk.snake-eater')
  click(button(root, 'Activate Snake Eater'))
  const fort = (suffix = '') => root.querySelector('[aria-label="Roll Fortitude' + suffix + '"]')
  expect(active()[0].effects[0].target).toBe('save.poison')
  if (count === 1) {
    const saved = loadCharacter(localStorage)
    saved.conditions.find(c => c.sourceId === 'fallout.perk.snake-eater').effects[0].target = 'save.fortitude'
    saveCharacter(localStorage, saved)
    sheet(2)
  }
  expect(root.querySelector('.ability-active').textContent).toContain('Fortitude versus poison only')
  click(fort())
  expect(root.querySelector('.roll-entry').textContent).not.toContain('Snake Eater')
  click(fort(' versus radiation'))
  expect(root.querySelector('.roll-entry').textContent).not.toContain('Snake Eater')
  expect(active()).toHaveLength(1)
  expect(fort(' versus poison').textContent).toContain('+' + count * 2)
  click(fort(' versus poison'))
  expect(root.querySelector('.roll-entry').textContent).toContain('Snake Eater')
  expect(active()).toHaveLength(0)
})

const ultra = { name: 'Ultra Immune System' }
test.each([
  [{ feats: [ultra] }, 6],
  [{ mutations: [ultra] }, 6],
  [{ mutations: [ultra], feats: [ultra] }, 6],
  [{ drawbacks: [{ name: 'Weak Immune System' }] }, 2],
])('immune changes affect only applicable Fortitude rolls (Future pp. 16, 210) %j', (traits, expected) => {
  const actor = { ...sampleCharacter, ...traits, created: true, id: 'immune' }
  saveCharacter(localStorage, actor)
  const root = sheet(1)
  expect(savingThrow(actor, 'Fortitude').modifier).toBe(4)
  expect(savingThrow(actor, 'Fortitude', { against: 'airborne', activeArmor: { matchingHelmet: true } }).modifier).toBe(expected + 5)
  for (const hazard of ['poison', 'radiation', 'disease', 'airborne pathogens']) {
    const roll = root.querySelector('[aria-label="Roll Fortitude versus ' + hazard + '"]')
    expect(roll.textContent).toContain('+' + expected)
    click(roll)
    expect(root.querySelector('.roll-entry').textContent).toContain('Immune System')
  }
})

test('Sudden Action changes the initiative count, not the base modifier (Core PDF p. 175)', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'guard', classes: [{ name: 'Bodyguard', levels: 4 }] })
  const root = sheet(1)
  click(root.querySelector('[aria-label="Roll Initiative"]'))
  click(button(root, 'Spend 1 AP'))
  const count = loadCharacter(localStorage).initiativeCount
  expect(count).toBe(Number(root.querySelector('.roll-result strong').textContent))
  choose(root, 'core.sudden-action')
  const input = root.querySelector('.ability-form input')
  changeValue(input, '5')
  expect(button(root, 'Activate Sudden Action').disabled).toBe(true)
  changeValue(input, '3')
  click(button(root, 'Activate Sudden Action'))
  expect(loadCharacter(localStorage).initiativeCount).toBe(count + 3)
  expect(button(root, 'Spend 1 AP')).toBeUndefined()
  sheet(2)
  expect(root.querySelector('.situational').textContent).toContain('Current initiative ' + (count + 3))
  click(button(root, 'End combat'))
  expect(loadCharacter(localStorage).initiativeCount).toBeUndefined()
  choose(root, 'core.sudden-action')
  click(root.querySelector('[aria-label="Roll Initiative"]'))
  expect(root.querySelector('.ability-form').textContent).toContain('No uses left this day')
})

test('Scientific Improvisation checks Craft, shares the AP limit and times the first use (Core PDF p. 177)', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'field', classes: [{ name: 'Field Scientist', levels: 2 }] })
  const root = sheet(1)
  choose(root, 'core.scientific-improvisation')
  changeValue(root.querySelector('.ability-form select'), 'skill.craft-structural.check')
  changeValue(root.querySelector('.ability-form input'), '5')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.95)
  try {
    click(button(root, 'Roll to activate Scientific Improvisation'))
    expect(active()[0].readyRounds).toBe(2)
    expect(root.querySelector('.roll-entry').textContent).toContain('DC 10')
    click(root.querySelector('[aria-label="Roll Strength"]'))
    expect(button(root, 'Spend 1 AP').disabled).toBe(true)
    click(button(root, 'Next round'))
    click(button(root, 'Use item · 2 rounds'))
    click(button(root, 'Next round'))
    expect(active()[0].rounds).toBe(1)
    click(button(root, 'Next round'))
    expect(active()).toEqual([])
  } finally { random.mockRestore() }
})

test('Intuition respects natural 1 and 20 on saves (Core PDF pp. 29, 133)', () => {
  const hero = { ...sampleCharacter, classes: [{ name: 'Dedicated', levels: 4 }], talents: [{ name: 'Intuition' }] }
  const use = (die, modifier) => activateAbility(hero, [], { id: 'core.intuition' },
    { roll: () => die + modifier, resolveCheck: () => ({ modifier }) }).message
  expect(use(1, 15)).toContain('Check failed')
  expect(use(20, -6)).toContain('Check succeeded')
})

test('Extreme Effort survives reload and unrelated rolls, then contributes exactly once (Core PDF p. 22)', () => {
  const root = sheet(1)
  expect(root.querySelector('#section-heading + h3').textContent).toBe('Play stats')
  expect(root.querySelector('.overview-tools > .quick-rolls + .situational')).toBe(root.querySelector('.situational'))
  click(root.querySelector('.situational summary'))
  click(button(root, 'Activate Extreme Effort'))
  expect(active()).toHaveLength(1)
  sheet(2)
  expect(root.querySelector('.ability-active').textContent).toContain('+2 Strength checks')
  click(root.querySelector('[aria-label="Roll Dexterity"]'))
  expect(active()).toHaveLength(1)
  click(root.querySelector('[aria-label="Roll Strength"]'))
  expect(active()).toHaveLength(0)
  expect(root.querySelector('.roll-entry').textContent).toContain('Extreme Effort')
  click(root.querySelector('[aria-label="Roll Strength"]'))
  expect(root.querySelector('.roll-entry').textContent).not.toContain('Extreme Effort')
})

test('Tactical Aid persists across roster switches and ticks only on the recipient (Core PDF p. 167)', () => {
  const ally = { ...sampleCharacter, created: true, id: 'ally', name: 'Kit' }
  saveCharacter(localStorage, ally)
  saveCharacter(localStorage, { ...ally, id: 'actor', name: 'Ash', talents: [], classes: [{ name: 'Soldier', levels: 4 }] })
  const root = sheet(1)
  click(root.querySelector('.situational summary'))
  const boxes = root.querySelectorAll('.ability-form input')
  click(boxes[0])
  click(boxes[1])
  click(button(root, 'Activate Tactical Aid · Attack'))
  expect(loadCharacter(localStorage).id).toBe('actor')
  expect(active()).toHaveLength(0)
  expect(activeAbilities(savedCharacters(localStorage)[0])[0].rounds).toBe(2)
  changeValue([...root.querySelectorAll('select')].find(s => s.value === 'actor'), 'ally')
  expect(root.querySelector('.ability-active').textContent).toContain('from Ash')
  click(button(root, 'Next round'))
  expect(active()[0].rounds).toBe(1)
  click(button(root, 'Next round'))
  expect(active()).toHaveLength(0)
})

test('Leadership rolls Diplomacy and applies the selected skill to the ally (Future PDF p. 27)', () => {
  const ally = { ...sampleCharacter, created: true, id: 'ally', name: 'Kit' }
  saveCharacter(localStorage, ally)
  saveCharacter(localStorage, { ...ally, id: 'actor', name: 'Ash', talents: [], classes: [{ name: 'Field Officer', levels: 1 }] })
  const root = sheet(1)
  click(root.querySelector('.situational summary'))
  click(root.querySelector('.ability-form input'))
  changeValue(root.querySelector('.ability-form select'), 'skill.jump.check')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.95)
  try {
    click(button(root, 'Roll to activate Leadership'))
    expect(root.querySelector('.situational [role=status]').textContent).toContain('Applied to Kit')
    expect(activeAbilities(savedCharacters(localStorage)[0])[0].effects[0]).toMatchObject({ target: 'skill.jump.check', value: 1 })
  } finally { random.mockRestore() }
})

test('Exploit Weakness uses the Intelligence check and changes attacks until combat ends (Core PDF p. 28)', () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'actor', talents: [{ name: 'Exploit Weakness' }] })
  const root = sheet(1)
  const random = vi.spyOn(Math, 'random').mockReturnValue(.95)
  try {
    click(root.querySelector('.situational summary'))
    click(button(root, 'Roll to activate Exploit Weakness'))
    expect(active()).toHaveLength(1)
    click(button(root, 'Combat'))
    click(root.querySelector('[aria-label="Roll Melee attack"]'))
    expect(root.querySelector('.roll-entry').textContent).toContain('INT instead of STR')
    click(button(root, 'End combat'))
    expect(active()).toHaveLength(0)
  } finally { random.mockRestore() }
})

test('typed bonuses overlap across general and specific scopes and one-hit reduction expires only on damage', () => {
  const effect = (target, value, bonusType) => ({ target, value, bonusType, op: 'add' })
  const conditions = [effect('save.all', 2, 'morale'), effect('save.will', 4, 'morale'),
    effect('defense.total', 1, 'dodge'), effect('defense.total', 2, 'dodge')]
    .map((e, i) => ({ kind: 'ability', name: String(i), effects: [e] }))
  conditions.push({ kind: 'ability', duration: 'damage', effects: [effect('stat.damage-reduction', 5)] })
  const actor = { ...sampleCharacter, conditions }
  expect(conditionRows(actor, ['save.will', 'save.all'])).toEqual([['1', 4]])
  expect(conditionRows(actor, ['defense.total'])).toHaveLength(2)
  expect(applyDamage(actor, null, 0).conditions).toHaveLength(5)
  expect(applyDamage(actor, null, 8)).toMatchObject({ hp: actor.hp - 3, conditions: conditions.slice(0, 4) })
})
