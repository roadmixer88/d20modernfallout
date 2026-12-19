// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { Combat } from './views/combat.jsx'
import { sampleCharacter } from './sample.js'
import { saveCharacter } from './character-storage.js'
import { click, changeValue, render } from './test-dom.js'
import { namedOptions } from '../../../packages/rules/attack-options.js'

const hero = { ...sampleCharacter, id: 'position', created: true, feats: [], talents: [], conditions: [], inventory: [], attacks: [] }
const field = (root, text) => [...root.querySelectorAll('.attack-options label')]
  .find(label => label.textContent.includes(text)).querySelector('input')

test('Position review · attacker prone and higher ground adjust melee only across Overview and Combat', () => {
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet />)
  const attack = () => root.querySelector('[aria-label="Roll Unarmed attack"]')
  changeValue(root.querySelector('#section'), 'combat')
  click(root.querySelector('#attack-setup summary'))
  click(field(root, 'Attacking prone'))
  click(field(root, 'Higher ground'))
  click(field(root, 'Flanking confirmed'))
  changeValue(root.querySelector('#section'), 'overview')
  click(attack())
  const latest = () => root.querySelector('.roll-entry').textContent
  expect(latest()).toMatch(/Attacking prone.4/)
  expect(latest()).toContain('Higher ground+1')
  expect(latest()).toContain('Flanking+2')
  changeValue(root.querySelector('#section'), 'combat')
  expect(field(root, 'Attacking prone').checked).toBe(true)
  const explosive = root.querySelector('.thrown-explosive')
  for (const input of explosive.querySelectorAll('input')) changeValue(input, '10')
  expect(explosive.textContent).toContain('Cannot throw while prone')
  expect(explosive.querySelector('button').disabled).toBe(true)
  click(root.querySelector('[aria-label="Roll Ranged attack"]'))
  expect(latest()).not.toMatch(/Attacking prone|Higher ground|Flanking/)
})

test('Position review · defender posture, lost Dexterity and flanking are separate from attacker choices', () => {
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.defense-context')
  click(panel.closest('details').querySelector('summary'))
  const [type, position] = panel.querySelectorAll('select')
  const total = () => Number(panel.closest('details').querySelector('summary strong').textContent)
  const base = total()
  for (const [name, melee, ranged] of [['Prone', -4, 4], ['Sitting or kneeling', -2, 2], ['Running', -2, 0]]) {
    changeValue(type, 'melee')
    changeValue(position, name)
    expect(total()).toBe(base + melee)
    changeValue(type, 'ranged')
    expect(total()).toBe(base + ranged)
    expect(field(root, 'Attacking prone').checked).toBe(false)
  }
  const toggle = text => click([...panel.querySelectorAll('label')].find(l => l.textContent.includes(text)).querySelector('input'))
  toggle('Another enemy')
  expect(panel.closest('details').textContent).toContain('Firing into melee')
  toggle('Target part')
  expect(panel.closest('details').textContent).not.toContain('Firing into melee')
  changeValue(type, 'melee')
  click([...panel.querySelectorAll('label')].find(l => l.textContent.includes('Enemies flank')).querySelector('input'))
  expect(panel.closest('details').textContent).toContain('Enemy attack +2')
})

test('Position review · prone blocks bows but preserves crossbows and shooting into melee penalties', () => {
  const onRoll = vi.fn()
  const attacks = ['Compound bow', 'Crossbow'].map(name => ({ id: name, name, attackType: 'Ranged', damage: '1d8', rangeIncrementFeet: 40 }))
  attacks.push({ ...attacks[0], id: "rock", name: "Improvised", thrown: true })
  const root = render(<Combat character={{ ...hero, attacks }} onRoll={onRoll} />)
  const bow = () => root.querySelector('[aria-label="Roll Compound bow attack"]')
  expect(root.querySelector('[aria-label="Roll Improvised attack"]')).toBeTruthy()
  expect(bow()).toBeTruthy()
  click(field(root, 'Attacking prone'))
  click(field(root, 'Target in melee'))
  expect(bow()).toBeNull()
  expect(root.querySelector('[aria-label="Roll Improvised attack"]')).toBeNull()
  click(root.querySelector('[aria-label="Roll Crossbow attack"]'))
  const { rows } = onRoll.mock.calls[0][0]
  expect(rows).toContainEqual(['Target in melee', -4])
  click(field(root, 'Target part'))
  click(field(root, 'Invisible to target'))
  click(root.querySelector('[aria-label="Roll Crossbow attack"]'))
  const next = onRoll.mock.calls[1][0].rows
  expect(next).not.toContainEqual(['Target in melee', -4])
  expect(next).toContainEqual(['Invisible attacker', 2])
  click(field(root, 'Target in melee'))
  click(field(root, 'Target in melee'))
  expect(field(root, 'Target part').checked).toBe(false)
  expect(rows.some(([name]) => /prone/i.test(name))).toBe(false)
})

test('Position review · adjacent longarms, Far Shot, falloff and maximum range (Core 79–80, 96–101)', () => {
  const shot = (distance, thrown = false, more = {}) => namedOptions({ ...hero, feats: [{ name: 'Far Shot' }] }, null,
    { name: 'Weapon', weaponGroup: thrown ? 'thrown' : 'shotgun', thrown, rangeIncrementFeet: 30 }, 'Ranged', '2d8', { distance, ...more })
  expect(shot(5).attack).toContainEqual(['Adjacent longarm attack', -4])
  expect(shot(5, false, { adjacent: false }).attack).toEqual([])
  expect(shot(44).attack).toEqual([])
  expect(shot(45).attack).toContainEqual(['Range penalty', -2])
  expect(shot(45).damage).toContainEqual(['Shotgun range', -1])
  expect(shot(450).beyond).toBe(false)
  expect(shot(451).beyond).toBe(true)
  expect(shot(60, true).attack).toContainEqual(['Range penalty', -2])
  expect(shot(300, true).beyond).toBe(false)
  expect(shot(301, true).beyond).toBe(true)
})
