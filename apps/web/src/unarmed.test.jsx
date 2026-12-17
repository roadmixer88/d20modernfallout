// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { unarmedDamage, unarmedProfile } from '../../../packages/rules/unarmed.js'
import { rollWithTraits } from '../../../packages/rules/special-rolls.js'
import { sampleCharacter } from './sample.js'
import { buildCharacter, creationContext, initialDraft } from './character-creation.js'
import { saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { Combat } from './views/combat.jsx'
import { QuickAttacks } from './views/quick-attacks.jsx'

const hero = (...names) => ({ ...sampleCharacter, conditions: [], specialAbilities: [], talents: [],
  feats: names.map(name => ({ name })) })
const roll = { modifier: 2, rows: [] }
const checkbox = text => click([...document.querySelectorAll('.unarmed-strike label')]
  .find(label => label.textContent.includes(text)).querySelector('input'))
const action = type => click(document.querySelector('[aria-label="Roll Unarmed ' + type + '"]'))
const confirm = () => click([...document.querySelectorAll('.unarmed-strike button')].find(b => b.textContent.startsWith('Confirm')))

test('Brawl replaces the nonlethal die and martial arts removes the lethal penalty (Core pp. 81–82, 85, 137, 168)', () => {
  const brawler = hero('Brawl', 'Improved Brawl')
  expect(unarmedProfile(hero(), roll, roll).sides).toBe(3)
  expect(unarmedProfile(hero('Brawl'), roll, roll).sides).toBe(6)
  expect(unarmedProfile(brawler, roll, roll)).toMatchObject({ sides: 8, attack: { modifier: 4 } })
  expect(unarmedProfile(brawler, roll, roll, { lethal: true })).toMatchObject({ sides: 3, attack: { modifier: 0 } })
  const artist = hero('Combat Martial Arts')
  expect(unarmedProfile(artist, roll, roll, { lethal: true })).toMatchObject({ sides: 4, attack: { modifier: 2 } })
  for (const [levels, sides] of [[1, 6], [4, 8], [8, 10]]) {
    artist.classes = [{ name: 'Martial Artist', levels }]
    expect(unarmedProfile(artist, roll, roll).sides).toBe(sides)
  }
})

test.each([['Extra Arms', 4, undefined, 8], ['Other', 2, 'mutation', 8], ['Other', 5, 'mutation', 9]])(
  'Extra Arms and %s +%i on Grapple in Combat (Future pp. 205–206)', (name, value, bonusType, total) => {
  const conditions = [{ kind: 'custom', name, effects: [{ op: 'add', target: 'attack.grapple.roll', value, bonusType }] }]
  const actor = { ...hero(), mutations: ['Extra Arms'], combat: [['Grapple', '+4']], conditions }
  const onRoll = vi.fn()
  const root = render(<Combat character={actor} onRoll={onRoll} />)
  click(root.querySelector('[aria-label="Roll Grapple attack"]'))
  expect(onRoll.mock.calls[0][0].modifier).toBe(total)
})

test('named bonuses apply once to grapple and unarmed attacks on Combat (Core pp. 90, 166)', () => {
  const actor = hero('Weapon Focus (Unarmed strike)', 'Brawl')
  actor.combat = [...actor.combat, ['Grapple', '+4']]
  actor.specialAbilities = [{ name: 'Weapon Focus', option: 'Grapple' }, { name: 'Weapon Focus', option: 'Unarmed strike' }]
  const onRoll = vi.fn()
  const root = render(<Combat character={actor} onRoll={onRoll} />)
  click(root.querySelector('[aria-label="Roll Grapple attack"]'))
  action('attack')
  expect(onRoll.mock.calls.map(([spec]) => spec.modifier)).toEqual([5, 6])
})

test('Knockout Punch forces nonlethal on the qualifying hit and Streetfighting adds one die (Core pp. 86, 88)', () => {
  const actor = hero('Improved Brawl', 'Knockout Punch', 'Improved Knockout Punch', 'Streetfighting', 'Drunken Master')
  const onRoll = vi.fn()
  render(<QuickAttacks character={actor} onRoll={onRoll} />)
  checkbox('Lethal')
  checkbox('Drunken')
  checkbox('flat-footed')
  checkbox('Streetfighting')
  action('attack')
  action('damage')
  expect(onRoll.mock.calls[0][0].modifier).toBe(8)
  expect(onRoll.mock.calls[1][0]).toMatchObject({ dice: '3d8', modifier: 6, extraDice: '1d4', label: expect.stringContaining('nonlethal') })
  action('damage')
  expect(onRoll.mock.calls[2][0]).toMatchObject({ dice: '1d3', label: expect.stringContaining('lethal') })
  expect(onRoll.mock.calls[2][0].extraDice).toBeUndefined()
})

test('Slayer automatically confirms on a hit, including across the Overview and Combat switch (Fallout p. 20)', () => {
  const actor = hero('Combat Martial Arts', 'Improved Combat Martial Arts', 'Advanced Combat Martial Arts', 'Slayer')
  const onRoll = vi.fn(spec => spec.onNatural?.(19))
  let combatChoices
  const onCombatChange = state => { combatChoices = state }
  const props = { character: actor, onRoll, onCombatChange }
  const root = render(<QuickAttacks {...props} combatChoices={combatChoices} />)
  changeValue(root.querySelector('.unarmed-strike input[type=number]'), '24')
  render(<QuickAttacks {...props} combatChoices={combatChoices} />)
  action('attack')
  render(<Combat {...props} combatChoices={combatChoices} />)
  expect(root.querySelector('.unarmed-strike [role=status]').textContent).toBe('Miss')
  changeValue(root.querySelector('.unarmed-strike input[type=number]'), '23')
  render(<Combat {...props} combatChoices={combatChoices} />)
  action('attack')
  render(<QuickAttacks {...props} combatChoices={combatChoices} />)
  action('damage')
  expect(onRoll.mock.lastCall[0]).toMatchObject({ critical: true, dice: '3d4', modifier: 6 })
})

test('a missed first attack clears Knockout Punch before the next roll', () => {
  const actor = hero('Brawl', 'Knockout Punch')
  const onRoll = vi.fn(spec => spec.onNatural?.(1))
  const root = render(<Combat character={actor} onRoll={onRoll} />)
  checkbox('flat-footed')
  action('attack')
  expect(root.querySelector('.unarmed-strike [role=status]').textContent).toBe('Miss')
  expect(root.querySelector('.unarmed-strike summary').textContent).toContain('1d6')
})

test('Finesse expands threats and Heavy Handed needs both checks with More Criticals (FALLOUT-04, Fallout p. 19)', () => {
  const actor = hero('More Criticals', 'More Criticals')
  actor.specialAbilities = [{ name: 'Heavy Handed' }, { name: 'Finesse' }]
  const dice = [19, 14, 13, 19, 14, 14]
  const onRoll = vi.fn(spec => spec.onNatural?.(dice.shift()))
  const root = render(<Combat character={actor} onRoll={onRoll} />)
  changeValue(root.querySelector('.unarmed-strike input[type=number]'), '20')
  for (const critical of [false, true]) {
    action('attack')
    confirm()
    confirm()
    expect(onRoll.mock.lastCall[0].modifier).toBe(6)
    action('damage')
    expect(onRoll.mock.lastCall[0]).toMatchObject({ critical, modifier: critical ? 8 : 4 })
  }
})

test('Silent Death doubles base damage and modifiers only (Fallout p. 19)', () => {
  const profile = unarmedProfile(hero('Silent Death', 'Streetfighting'), roll, roll, { silent: true })
  expect(unarmedDamage(profile, false, true)).toMatchObject({ dice: '2d3', modifier: 4, extraDice: '1d4' })
})

test('automatic confirmation satisfies Heavy Handed and damage multipliers combine additively', () => {
  const actor = hero('Silent Death', 'Slayer', 'Combat Martial Arts', 'Advanced Combat Martial Arts')
  actor.specialAbilities = [{ name: 'Heavy Handed' }]
  actor.classes = [{ name: 'Glowing One', levels: 5 }]
  const profile = unarmedProfile(actor, roll, roll, { silent: true })
  expect(profile.confirmations).toBe(0)
  const spec = unarmedDamage(profile, true)
  // ×3 critical, ×2 Silent Death and ×1.5 Increased Damage combine to ×4.5.
  expect(spec).toMatchObject({ dice: '4d4', copies: 4, modifier: 8, multiplier: 1.5 })
  expect(rollWithTraits(actor, spec, () => .99).roll.total).toBe(27)
})

test('a saved hero can threaten from Overview, then roll damage and spend Streetfighting on Combat', async () => {
  const draft = { ...initialDraft, name: 'Ash', className: 'Strong', talent: 'Melee Smash', background: 'Wastelander',
    featOne: 'Brawl', buy: { STR: 15, DEX: 15, CON: 14, INT: 10, WIS: 12, CHA: 10 } }
  const actor = buildCharacter(draft, creationContext(draft))
  actor.feats.push({ name: 'Slayer' }, { name: 'Streetfighting' })
  saveCharacter(localStorage, actor)
  const page = render(<CharacterSheet loadCatalog={async () => []} />)
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    action('attack')
    await act(async () => [...page.querySelectorAll('.tabs button')].find(b => b.textContent === 'Combat').click())
    checkbox('Streetfighting')
    action('damage')
    const entry = page.querySelector('.roll-entry')
    expect(entry.textContent).toContain('Unarmed critical damage')
    expect(entry.textContent).toContain('Streetfighting')
    expect(entry.querySelector('strong').textContent).toBe('22')
    expect(page.querySelector('.unarmed-strike').textContent).toContain('Used this round')
  } finally {
    random.mockRestore()
  }
})
