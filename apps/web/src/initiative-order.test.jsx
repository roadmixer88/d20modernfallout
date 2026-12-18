// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { initiativeOrder } from '../../../packages/rules/initiative-order.js'

function combat(key) {
  const root = render(<CharacterSheet key={key} loadCatalog={async () => []} />)
  changeValue(root.querySelector('#section'), 'combat')
  click(root.querySelector('.initiative-order summary'))
  return root
}

test('Initiative review · preserve the original modifier through reload and clear it at combat end', () => {
  const root = combat(1)
  const random = vi.spyOn(Math, 'random').mockReturnValue(.45)
  click(root.querySelector('.initiative-order [aria-label="Roll Initiative"]'))
  random.mockRestore()
  expect(loadCharacter(localStorage)).toMatchObject({ initiativeCount: 12, initiativeModifier: 2 })
  combat(2)
  expect(root.querySelector('.initiative-order li').textContent).toContain('12 (+2)')
  const advance = label => click([...root.querySelectorAll('.situational button')].find(b => b.textContent === label))
  expect(loadCharacter(localStorage).initiativeModifier).toBe(2)
  advance('End combat')
  expect(loadCharacter(localStorage).initiativeModifier).toBeUndefined()
  expect(root.querySelector('.initiative-order li')).toBeNull()
})

test('Initiative review · surprise only with mixed awareness and temporary opponents', () => {
  const order = combat(1).querySelector('.initiative-order')
  expect(order.textContent).toContain('Awaiting initiative')
  for (const [key, value] of Object.entries({ combatant: 'Patrol', count: '15', modifier: '3' }))
    changeValue(order.querySelector('[name=' + key + ']'), value)
  click(order.querySelector('[name=unaware]'))
  click(order.querySelector('[type=submit]'))
  expect(order.querySelector('li').textContent).toContain('Skip surprise')
  for (const choice of ['unaware', 'out']) {
    changeValue(order.querySelector('select'), choice)
    expect(order.textContent).toContain('No surprise round')
  }
  click(order.querySelector('li button'))
  expect(order.querySelector('li')).toBeNull()
  click([...order.querySelectorAll('button')].find(b => b.textContent.startsWith('Clear opponents')))
  expect(order.querySelector('select').value).toBe('aware')
})

test('Initiative review · Bruisers last, modifier ties, legacy and late arrivals', () => {
  const rows = [1, 3, 3].map(modifier => ({ count: 8, modifier }))
  const { turns, pending } = initiativeOrder([{ count: 25, bruiser: true, modifier: 5 }, ...rows, { name: 'Late' }])
  expect(turns.map(row => row.modifier)).toEqual([3, 3, 1, 5])
  expect(turns.map(row => row.tie)).toEqual(['Reroll tie', 'Reroll tie', null, null])
  expect(pending).toEqual([{ name: 'Late' }])

  const hero = { ...sampleCharacter, created: true, initiativeCount: 8, initiativeModifier: 1 }
  saveCharacter(localStorage, { ...hero, id: 'heavy', name: 'Heavy', initiativeCount: 25,
    specialAbilities: [{ name: 'Bruiser' }] })
  saveCharacter(localStorage, { ...hero, id: 'scout', name: 'Scout', initiativeModifier: 3 })
  saveCharacter(localStorage, { ...hero, id: 'guard', name: 'Guard' })
  const order = combat(1).querySelector('.initiative-order')
  expect([...order.querySelectorAll('li')].map(li => li.textContent)).toEqual([
    'Scout · 8 (+3)', 'Guard · 8 (+1)', 'Heavy · 25 (+1) · Bruiser',
  ])
  expect(initiativeOrder([...rows, { count: 8 }]).turns[0].tie).toBe('Compare original modifiers')
})
