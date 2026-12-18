// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { brainBuster, handUse, otherEnd } from '../../../packages/rules/paired-attacks.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

test('Brain buster · profile recognizes both ends and rejects name-only imitations (Apocalypse p. 25)', () => {
  const weapon = { ...brainBuster, damage: '1d6' }
  expect(otherEnd(weapon)).toBe('1d8')
  expect(otherEnd({ ...weapon, damage: '1d8' })).toBe('1d6')
  expect(handUse(weapon)).toBe('double')
  for (const patch of [{ name: 'Club' }, { damage: '2d6' }, { critical: '20' }, { kind: 'firearm' }, { weightLb: 1 }]) {
    expect(handUse({ ...weapon, ...patch })).toBe('two')
  }
})

test('Brain buster · Gear saves the primary die and Full attack rolls each end with light off-hand penalties', async () => {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'paired', created: true, species: 'Human',
    feats: [{ name: 'Archaic Weapons Proficiency' }] })
  async function open(key, section) {
    const root = render(<CharacterSheet key={key} loadCatalog={async () => []} />)
    await act(async () => changeValue(root.querySelector('#section'), section))
    return root
  }
  const gear = await open('add', 'gear')
  const view = gear.querySelector('.brain-buster')
  click(view.querySelector('summary'))
  changeValue(view.querySelector('select'), '1d8')
  click(view.querySelector('button'))
  click(gear.querySelector('[aria-label="Equip Brain buster"]'))
  const item = loadCharacter(localStorage).inventory.at(-1)
  expect(item.customEquipment).toMatchObject({ damage: '1d8', critical: '19–20', weightLb: 8, size: 'Large' })
  const root = await open('reload', 'combat')
  const panel = root.querySelector('.paired-attacks').closest('details')
  click(panel.querySelector('summary'))
  const [primary, off] = panel.querySelectorAll('select')
  changeValue(primary, item.id)
  changeValue(off, item.id)
  const roll = name => panel.querySelector('[aria-label="Roll ' + name + '"]')
  expect(roll('Primary · Brain buster attack 1').textContent).toContain('+0')
  expect(roll('Off hand · Brain buster attack 1').textContent).toContain('−4')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    click(roll('Primary · Brain buster damage'))
    expect(root.querySelector('.roll-result strong').textContent).toBe('10')
    click(roll('Off hand · Brain buster damage'))
    expect(root.querySelector('.roll-result strong').textContent).toBe('7')
  } finally { random.mockRestore() }
})
