// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { fullAttack, handUse, pairPenalties, primaryAttacks } from '../../../packages/rules/paired-attacks.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { PairedAttacks } from './views/paired-attacks.jsx'
import { CharacterSheet } from './pages/character-sheet.jsx'
import { saveCharacter } from './character-storage.js'

const hero = (tier, bab = 11) => ({ ...sampleCharacter,
  feats: ['', 'Improved ', 'Advanced '].slice(0, tier).map(prefix => ({ name: prefix + 'Two-Weapon Fighting' })),
  saves: [['Base Attack Bonus', bab]], conditions: [], talents: [] })
const profile = (id, size, type = 'Melee') => ({
  weapon: { id, name: id, size }, key: id, use: handUse({ id, size }), type, damage: '1d6',
  attack: { modifier: 14, rows: [['Base Attack Bonus', 11], ['Strength', 3]], targets: ['attack.roll', id] },
  damageRoll: { modifier: 5, rows: [['Strength', 3], ['Melee Smash', 2]], targets: ['damage.roll', id] },
})
const first = profile('A', 'Medium')
const second = profile('B', 'Small')

test('Overview and Combat share the selected full attack and roll off-hand penalties once', () => {
  saveCharacter(localStorage, { ...hero(2, 6), created: true, id: 'pair-fixture', equipped: { weaponIds: ['legacy-0'] } })
  const root = render(<CharacterSheet loadCatalog={async () => []} />)
  const panel = () => root.querySelector('.paired-attacks').closest('details')
  click(panel().querySelector('summary'))
  changeValue(panel().querySelectorAll('select')[1], 'unarmed')
  expect(panel().textContent).toContain('Off hand · Unarmed strike')
  changeValue(root.querySelector('#section'), 'combat')
  click(panel().querySelector('summary'))
  click(panel().querySelector('[aria-label="Roll Off hand · Unarmed strike attack 2"]'))
  expect(root.querySelector('.roll-entry').textContent).toContain('Off hand attack 2')
  expect(root.querySelector('.roll-entry').textContent).toContain('Two-Weapon Fighting · Off hand')
})

test('Core Table 5-3 applied once with campaign CORE-21', () => {
  const penalties = (level, light) => {
    const { primary, off } = pairPenalties(hero(level), light)
    return [primary, off]
  }
  expect(penalties(0, false)).toEqual([-6, -10])
  expect(penalties(0, true)).toEqual([-4, -8])
  expect(penalties(1, false)).toEqual([-4, -4])
  expect(penalties(1, true)).toEqual([-2, -2])
  expect(penalties(2, true)).toEqual([0, 0])
  expect(penalties(3, false)).toEqual([-4, -4])
})

test('full attacks derive primary and off-hand sequences independently (Core pp. 41, 78, 86, 139)', () => {
  expect([0, 5, 6, 10, 11, 15, 16, 20].map(bab => primaryAttacks(hero(0, bab)))).toEqual([1, 1, 2, 2, 3, 3, 4, 4])
  const modifiers = (tier, off) => fullAttack(hero(tier, 16), first, off).hands
    .map(hand => hand.attacks.map(attack => attack.modifier))
  expect(modifiers(0)).toEqual([[14, 9, 4, -1]])
  expect(modifiers(1, second)).toEqual([[12, 7, 2, -3], [12]])
  expect(modifiers(2, second)).toEqual([[14, 9, 4, -1], [14, 9]])
  expect(modifiers(3, second)).toEqual([[14, 9, 4, -1], [14, 9, 4]])
  expect(modifiers(3, profile('C', 'Medium'))).toEqual([[10, 5, 0, -5], [10, 5, 0]])
})

test('pair validation covers mixed types, size, ownership, double weapons and Living Weapon (Core pp. 86, 139, 168)', () => {
  const ranged = profile('R', 'Small', 'Ranged')
  expect(fullAttack(hero(1), first, ranged).error).toMatch(/Improved/)
  expect(fullAttack(hero(2), first, ranged).hands[1].damageRoll.modifier).toBe(5)
  expect(fullAttack(hero(1), first, first).error).toMatch(/different/)
  expect(fullAttack(hero(1), profile('L', 'Large'), first).error).toMatch(/two hands/)
  const double = { ...first, use: 'double', damageRoll: { modifier: 6, rows: [['Two-handed Strength bonus', 1]] } }
  expect(fullAttack(hero(1), double, double).hands.map(hand => hand.damageRoll.modifier)).toEqual([5, 4])
  const artist = { ...hero(2), classes: [{ name: 'Martial Artist', levels: 3 }] }
  expect(fullAttack(artist, first, profile('unarmed')).error).toMatch(/Living Weapon/)
  expect(fullAttack(artist, profile('unarmed'), first).hands.length).toBe(2)
  const weak = { ...hero(1), temporary: { STR: 8 } }
  expect(fullAttack(weak, first, second).hands[1].damageRoll.modifier).toBe(5)
})

test('roll controls keep original targets and adjust only positive Strength for off-hand damage (Core PDF pp. 131–132)', () => {
  const onRoll = vi.fn()
  const character = { ...hero(3), temporary: { STR: 16 } }
  const root = render(<PairedAttacks character={character} profiles={[first, second]} onRoll={onRoll} />)
  click(root.querySelector('summary'))
  changeValue(root.querySelectorAll('select')[1], 'B')
  click(root.querySelector('[aria-label="Roll Off hand · B attack 3"]'))
  expect(onRoll.mock.calls[0][0]).toMatchObject({ modifier: 4, targets: ['attack.roll', 'B'] })
  click(root.querySelector('[aria-label="Roll Off hand · B damage"]'))
  expect(onRoll.mock.calls[1][0]).toMatchObject({ dice: '1d6', minimum: 1, modifier: 3, targets: ['damage.roll', 'B'] })
  expect(second.damageRoll.modifier).toBe(5)
})

test('active full-round abilities add one eligible highest attack without reapplying their penalty (Core pp. 169–170)', () => {
  const active = id => ({ ...hero(2, 6), conditions: [{ kind: 'ability', sourceId: 'core.' + id }] })
  const flurry = active('flurry-of-blows')
  const strike = profile('unarmed')
  expect(fullAttack(flurry, strike).hands[0].attacks.map(roll => roll.modifier)).toEqual([14, 14, 9])
  expect(fullAttack(flurry, strike, undefined, { name: 'Armor' }).hands[0].attacks.length).toBe(2)
  const lightning = active('lightning-shot')
  const ranged = profile('R', 'Small', 'Ranged')
  expect(fullAttack(lightning, ranged).hands[0].attacks.length).toBe(2)
  ranged.weapon.proficiency = 'Personal Firearms Proficiency'
  expect(fullAttack(lightning, ranged).hands[0].attacks.map(roll => roll.modifier)).toEqual([14, 14, 9])
})

test('full attacks preserve contextual damage options through the shared roll callback', () => {
  const onRoll = vi.fn()
  const current = { ...first, options: { extraDice: '1d6', mode: 'Extra die', increased: true } }
  const root = render(<PairedAttacks character={hero(2)} profiles={[current]} onRoll={onRoll} />)
  click(root.querySelector('[aria-label="Roll Primary · A damage"]'))
  expect(onRoll.mock.calls[0][0]).toMatchObject({ extraDice: '1d6', extraName: 'Extra die', multiplier: 1.5 })
})

test('critical confirmation keeps the iterative attack modifier and the selected hand even for identical copies', () => {
  const onRoll = vi.fn(spec => spec.onNatural?.(20))
  const copy = { ...second, weapon: { ...second.weapon, quantity: 2 } }
  const root = render(<PairedAttacks character={hero(3)} profiles={[copy]} onRoll={onRoll} />)
  click(root.querySelector('summary'))
  changeValue(root.querySelectorAll('.paired-attacks select')[1], 'B')
  click(root.querySelector('[aria-label="Roll Off hand · B attack 3"]'))
  const confirmations = [...root.querySelectorAll('button')].filter(button => button.textContent.startsWith('Confirm '))
  expect(confirmations.map(button => button.textContent)).toEqual(['Confirm Off hand · B'])
  click(confirmations[0])
  expect(onRoll.mock.calls[1][0].modifier).toBe(4)
  click(root.querySelector('[aria-label="Roll Off hand · B damage"]'))
  expect(onRoll.mock.calls[2][0]).toMatchObject({ dice: '2d6', modifier: 8, critical: true })
  click(root.querySelector('[aria-label="Roll Primary · B damage"]'))
  expect(onRoll.mock.calls[3][0]).toMatchObject({ dice: '1d6', modifier: 5, critical: false })
})
