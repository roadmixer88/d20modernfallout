// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { fullAttack, handUse, oneHanderModifier } from '../../../packages/rules/paired-attacks.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter, saveCharacter } from './character-storage.js'

const hero = tier => ({ ...sampleCharacter, created: true, id: 'pair-' + tier, actionPoints: 4,
  equipped: { weaponIds: ['legacy-0'] }, saves: [['Base Attack Bonus', 6]], talents: [], conditions: [],
  feats: ['', 'Improved '].slice(0, tier).map(prefix => ({ name: prefix + 'Two-Weapon Fighting' })) })

const profile = (id, use) => ({ key: id, weapon: { id }, use, type: 'Melee',
  attack: { modifier: 6, rows: [] }, damageRoll: { modifier: 0, rows: [] } })

// Core pp. 86, 139. Apply Table 5-3 only once, then the separate iterative penalty.
test('Special continuity · both hands and the second strike follow CORE-21', () => {
  for (const [tier, normal, light] of [
    [0, [[0, -5], [-4]], [[2, -3], [-2]]],
    [1, [[2, -3], [2]], [[4, -1], [4]]],
    [2, [[2, -3], [2, -3]], [[6, 1], [6, 1]]],
  ]) {
    const strikes = (a, b) => fullAttack(hero(tier), a, b).hands.map(h => h.attacks.map(r => r.modifier))
    expect(strikes(profile('A', 'one'), profile('B', 'one'))).toEqual(normal)
    expect(strikes(profile('A', 'one'), profile('unarmed', 'light'))).toEqual(light)
    const staff = profile('staff', 'double')
    expect(strikes(staff, staff)).toEqual(light)
  }
})

test('Special continuity · longarms and shotguns still require both hands on larger heroes (FALLOUT-54)', () => {
  const actor = { ...hero(2), specialAbilities: ['One Hander'] }
  for (const weaponGroup of ['longarm', 'shotgun']) {
    const weapon = { id: weaponGroup, name: weaponGroup === 'longarm' ? 'Pipe Rifle' : 'Shotgun', size: 'Medium', weaponGroup }
    expect(handUse(weapon, 'Large')).toBe('two')
    expect(oneHanderModifier(actor, weapon, 'Large')).toBe(-1)
    const primary = { ...profile(weaponGroup, handUse(weapon, 'Large')), weapon, type: 'Ranged' }
    expect(fullAttack(actor, primary, { ...profile('pistol', 'light'), type: 'Ranged' }).error).toMatch(/both hands/)
  }
})

test('Special continuity · switching heroes resets hands but keeps attack spending through reload until the next round', () => {
  saveCharacter(localStorage, hero(0))
  saveCharacter(localStorage, hero(2))
  const sheet = render(<CharacterSheet />)
  const off = () => sheet.querySelectorAll('.paired-attacks select')[1]
  const button = text => [...sheet.querySelectorAll('button')].find(b => b.textContent === text)
  const attack = n => sheet.querySelector('[aria-label="Roll Off hand · Unarmed strike attack ' + n + '"]')
  const switchTo = id => changeValue(sheet.querySelector('.creation-entry select'), id)
  const pair = () => {
    const summary = sheet.querySelector('.paired-attacks').closest('details').querySelector('summary')
    if (!summary.parentElement.open) click(summary)
    expect(off().value).toBe('')
    changeValue(off(), 'unarmed')
  }
  pair()
  click(attack(2))
  click(button('Spend 1 AP'))
  expect(loadCharacter(localStorage).actionPoints).toBe(3)
  switchTo('pair-0')
  pair()
  expect(attack(2)).toBeNull()
  click(attack(1))
  expect(button('Spend 1 AP').disabled).toBe(false)
  expect(loadCharacter(localStorage).actionPoints).toBe(4)
  switchTo('pair-2')
  pair()
  render(<CharacterSheet key="reload" />)
  pair()
  click(attack(2))
  expect(button('Spend 1 AP').disabled).toBe(true)
  click(button('Next round'))
  pair()
  click(attack(2))
  click(button('Spend 1 AP'))
  expect(loadCharacter(localStorage).actionPoints).toBe(2)
})
