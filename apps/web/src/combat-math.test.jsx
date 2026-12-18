// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

afterEach(() => vi.restoreAllMocks())

async function combat(score = 14, twoHanded = false) {
  const abilities = sampleCharacter.abilities.map(row => row.key === 'STR'
    ? { ...row, score, mod: score === 6 ? '-2' : '+2' } : row)
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'hero', species: 'Human',
    abilities, feats: [], specialAbilities: [], inventory: [], armor: [], equipped: { weaponIds: [] },
    attacks: [{ id: 'club', name: 'Club', attackType: 'Melee', damage: '1d6', damageAbility: 'STR', twoHanded }] })
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'combat'))
  return root
}

// Core PDF pp. 130–132, 137.
test.each([
  [14, false, 0, 3],
  [14, true, 0, 4],
  [6, true, .99, 4],
  [6, false, 0, 1],
])('Combat math · STR %i two-handed %s random %f gives %i damage', async (score, twoHanded, random, damage) => {
  const root = await combat(score, twoHanded)
  vi.spyOn(Math, 'random').mockReturnValue(random)
  click(root.querySelector('[aria-label="Roll Club damage"]'))
  expect(root.querySelector('.roll-result strong').textContent).toBe(String(damage))
})

test('Combat math · confirmed club hit rolls twice and repeats Strength', async () => {
  const root = await combat()
  const target = [...root.querySelectorAll('label')].find(el => el.textContent.startsWith('Target Defense'))
  changeValue(target.querySelector('input'), '12')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  click(root.querySelector('[aria-label="Roll Club attack"]'))
  click([...root.querySelectorAll('button')].find(b => b.textContent.startsWith('Confirm Club')))
  random.mockReturnValueOnce(0)
  click(root.querySelector('[aria-label="Roll Club damage"]'))
  expect(root.querySelector('.roll-result strong').textContent).toBe('11') // 1 + 6 + 2 + 2
})

// Core PDF pp. 133–134.
test.each([[1, 1, 'Full damage · 9'], [20, 50, 'Reflex for half · 4']])(
  'Combat math · natural %i overrides Reflex DC %i', async (die, dc, outcome) => {
    const root = await combat()
    const field = name => root.querySelector('[name="' + name + '"]')
    changeValue(field('damage'), '9')
    changeValue(field('damageSave'), 'area')
    changeValue(field('reflexDC'), String(dc))
    vi.spyOn(Math, 'random').mockReturnValue((die - .5) / 20)
    click([...root.querySelectorAll('button')].find(b => b.textContent === 'Roll Reflex'))
    expect(root.textContent.includes(outcome + ' before DR')).toBe(true)
  })

test('Combat math · Medium unarmed strike deals 1d3 plus Strength nonlethal by default', async () => {
  const root = await combat()
  vi.spyOn(Math, 'random').mockReturnValue(.99)
  click(root.querySelector('[aria-label="Roll Unarmed damage"]'))
  expect(root.querySelector('.roll-result strong').textContent).toBe('5')
  expect(root.querySelector('.roll-entry').textContent).toContain('nonlethal')
})
