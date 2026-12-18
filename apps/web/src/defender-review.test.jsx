// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

function incoming(...feats) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'defender',
    feats: feats.map(name => ({ name })), talents: [], conditions: [] })
  const root = render(<CharacterSheet loadCatalog={async () => []} />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.defense-context').closest('details')
  click(panel.querySelector('summary'))
  const [attack, position] = panel.querySelectorAll('select')
  return { panel, attack, position, result: () => panel.querySelector('[role="status"]').textContent }
}

test('Defender review · pinned retains class Defense while helpless replaces it (Core PDF pp. 145–147)', () => {
  const { panel, attack, position, result } = incoming()
  const initial = Number(result().split(' ')[1])
  changeValue(position, 'Pinned')
  // Replace Dexterity +2 with −5 and apply a further −4 against melee.
  expect(result()).toBe('Defense ' + (initial - 11))
  changeValue(attack, 'ranged')
  expect(result()).toBe('Defense ' + (initial - 7))
  changeValue(position, 'Helpless')
  expect(result()).toBe('Defense 5')
  click([...panel.querySelectorAll('label')].find(label => label.textContent.includes('Nonadjacent')).querySelector('input'))
  expect(result()).toBe('Defense 5 · Enemy attack +5')
  changeValue(attack, 'melee')
  expect(result()).toBe('Defense 5')
  changeValue(position, '')
  expect(result()).toBe('Defense ' + initial)
})

test('Defender review · standing provokes only from prone (Core PDF pp. 136, 138)', () => {
  const { panel, position } = incoming()
  changeValue(position, 'Prone')
  expect(panel.textContent).toContain('Standing takes a move action and provokes an attack of opportunity')
  expect(panel.textContent).not.toContain('Flexible allows')
  changeValue(position, 'Sitting or kneeling')
  expect(panel.textContent).toContain('Standing takes a move action and does not provoke')
})

test('Defender review · Flexible combines standing and limited movement (Fallout PDF p. 18)', () => {
  const { panel, position } = incoming('Flexible')
  for (const posture of ['Prone', 'Sitting or kneeling']) {
    changeValue(position, posture)
    expect(panel.textContent).toContain('moving up to 10 feet in that action, subject to speed and normal provocation')
  }
  changeValue(position, '')
  expect(panel.textContent).not.toContain('Flexible allows')
})
