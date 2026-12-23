// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { knockoutDamage } from '../../../packages/rules/knockout-blow.js'
import { specialAttackHit } from '../../../packages/rules/special-attack.js'

function open(overrides = {}) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'striker', created: true, ...overrides })
  const root = render(<CharacterSheet loadCatalog={async () => []} />)
  changeValue(root.querySelector('#section'), 'combat')
  click(root.querySelector('.special-attacks > summary'))
  const view = root.querySelector('.knockout-blow')
  click(view.querySelector('summary'))
  const field = name => view.querySelector('[name="' + name + '"]')
  const attack = [...view.querySelectorAll('button')].find(button => button.textContent.startsWith('Attack '))
  expect(attack.disabled).toBe(true)
  click(field('helpless'))
  expect(attack.disabled).toBe(true)
  click(field('eligible'))
  expect(attack.disabled).toBe(true)
  click(field('ready'))
  return { root, view, attack, field, damage: () => view.querySelector('[role=status] button') }
}

test('Knockout Blow · AP changes a miss to an automatic nonlethal critical against a helpless target (Core p. 148)', () => {
  const { root, view, attack, field, damage } = open({ specialAbilities: [{ name: 'Heavy Handed' }],
    feats: [{ name: 'Improved Knockout Punch' }], conditions: [{ id: 'aim', name: 'Aim', kind: 'ability', duration: 'roll',
      effects: [{ op: 'add', target: 'attack.roll', value: 1 }] }] })
  changeValue(field('size'), 'Fine')
  expect(attack.textContent).toContain('5 vs Defense 13')
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(.1).mockReturnValue(.99)
  try {
    click(attack)
    expect(view.textContent).toContain('Miss')
    expect(loadCharacter(localStorage).conditions).toEqual([])
    click([...root.querySelectorAll('button')].find(b => b.textContent === 'Spend 1 AP'))
    expect(loadCharacter(localStorage).actionPoints).toBe(3)
    // An unrelated natural 1 cannot replace the AP-adjusted hit.
    random.mockReturnValueOnce(0)
    click(root.querySelector('[aria-label="Roll Melee attack"]'))
    click(damage())
    expect(root.querySelector('.roll-entry').textContent).toContain('nonlethal critical')
    // 2 × (1d3 + 2 STR + 2 Heavy Handed), with no Knockout Punch multiplier.
    expect(root.querySelector('.roll-result strong').textContent).toBe('14')
    expect(damage()).toBeNull()
    expect(attack.disabled).toBe(true)
  } finally { random.mockRestore() }
})

test('Knockout Blow · lethal conversion, native nonlethal weapons, critical damage and changed targets (CORE-26)', () => {
  const { root, field, attack, damage } = open({ attacks: [...sampleCharacter.attacks,
    ...['Sap', 'Tonfa', 'Rifle'].map(name => ({ id: name, name, attackType: name === 'Rifle' ? 'Ranged' : 'Melee', damage: '1d4' }))] })
  expect(field('weapon').textContent).not.toContain('Rifle')
  for (const name of ['Sap', 'Tonfa']) {
    changeValue(field('weapon'), name)
    expect(attack.textContent).toContain('4 vs Defense 5')
  }
  changeValue(field('weapon'), 'legacy-0')
  expect(attack.textContent).toContain('0 vs Defense 5')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(attack)
    expect(damage()).toBeTruthy()
    changeValue(field('size'), 'Small')
    expect(damage()).toBeNull()
    click(field('ready'))
    click(attack)
    click(damage())
    expect(root.querySelector('.roll-result strong').textContent).toBe('16')
  } finally { random.mockRestore() }
})

test('Knockout Blow · Investigator waiver, natural dice, Jinx and critical flat modifiers', () => {
  const { field, attack } = open({ classes: [{ name: 'Investigator', levels: 4 }] })
  changeValue(field('weapon'), 'legacy-0')
  expect(attack.textContent).toContain('4 vs Defense 5')
  const hit = (die, result, exposed) => specialAttackHit({ roll: { dice: [die] }, result, exposed }, 5)
  expect(hit(1, 8)).toBe(false)
  expect(hit(2, 8, true)).toBe(false)
  expect(hit(2, 5)).toBe(true)
  expect(hit(20, 4)).toBe(true)
  expect(knockoutDamage({ weapon: {}, damage: '2d4+2', damageRoll: { rows: [], modifier: 3 },
    options: {}, attack: {} })).toMatchObject({ dice: '4d4', modifier: 10, critical: true })
})

test('Knockout Blow · disabled heroes cannot spend a full round', () => {
  expect(open({ hp: 0 }).attack.disabled).toBe(true)
})

test('Knockout Blow · removing an improvised weapon invalidates the prior hit even if restored', () => {
  const { root, field, attack, damage } = open()
  click(root.querySelector('.attack-options summary'))
  const options = [...root.querySelectorAll('.attack-options label')].find(l => l.textContent.includes('Improvised attack')).querySelector('select')
  const size = options.options[1].value
  changeValue(options, size)
  changeValue(field('weapon'), 'improvised-' + size)
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(attack)
    expect(damage()).toBeTruthy()
    changeValue(options, '')
    expect(damage()).toBeNull()
    expect(attack.disabled).toBe(true)
    changeValue(options, size)
    changeValue(field('weapon'), 'improvised-' + size)
    expect(damage()).toBeNull()
  } finally { random.mockRestore() }
})

test('Knockout Blow · Silent Death adds one unarmed copy and Streetfighting adds one die per round (Fallout p. 19, Core pp. 88, 132)', () => {
  const { root, field, attack, damage } = open({ feats: [{ name: 'Silent Death' }, { name: 'Streetfighting' }] })
  click(field('silent'))
  click(field('street'))
  changeValue(field('size'), 'Large')
  expect(field('silent').checked).toBe(false)
  expect(field('street').checked).toBe(false)
  click(field('silent'))
  click(field('street'))
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(attack)
    expect(damage().textContent).toContain('3d3 + 1d4')
    expect(loadCharacter(localStorage).abilityUses?.['round:streetfighting']).toBeUndefined()
    click(damage())
    expect(root.querySelector('.roll-result strong').textContent).toBe('19')
    expect(loadCharacter(localStorage).abilityUses['round:streetfighting']).toBe(1)
    expect(field('street').disabled).toBe(true)
    expect(field('silent').checked).toBe(false)
  } finally { random.mockRestore() }
})

test('Knockout Blow · Streetfighting allows a light weapon without multiplying the extra die', () => {
  const { root, field, attack, damage } = open({ feats: [{ name: 'Silent Death' }, { name: 'Streetfighting' }],
    attacks: [...sampleCharacter.attacks, { id: 'sap', name: 'Sap', attackType: 'Melee', size: 'Small', damage: '1d6', damageAbility: 'STR' }] })
  changeValue(field('weapon'), 'legacy-0')
  expect(field('street')).toBeNull()
  changeValue(field('weapon'), 'sap')
  expect(field('silent')).toBeNull()
  click(field('street'))
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(attack)
    click(damage())
    expect(root.querySelector('.roll-result strong').textContent).toBe('20')
    expect(field('street').disabled).toBe(true)
  } finally { random.mockRestore() }
})
