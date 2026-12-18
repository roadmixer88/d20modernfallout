// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { saveCharacter } from './character-storage.js'

function open(name) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'scout', skills: [{ name, ranks: 3, total: '+5', abilityMod: '+2' }], feats: [] })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  changeValue(root.querySelector('#skill-search'), name)
  const panel = root.querySelector('.detection-check')
  click(panel.closest('.skill-row').querySelector('summary'))
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name=' + key + ']')
  return { set: (key, value) => changeValue(field(key), String(value)), toggle: key => click(field(key)),
    result: () => panel.querySelector('[role=status]').textContent }
}

test('Detection review · sound, opposed examples and listener adjustments remain separate', () => {
  const { result, set, toggle } = open('Listen')
  for (const [i, text] of ['DC -10', 'DC 0', 'DC 5', 'DC 10', 'typical result 15', 'typical result 20', 'DC 30', 'Oppose Move Silently'].entries()) {
    set('task', i)
    expect(result()).toContain(text)
  }
  set('barrier', 5)
  expect(result()).toContain('Oppose Move Silently +5')
  set('task', 1)
  expect(result()).toContain('DC 5')
  set('barrier', 15)
  set('distance', 19)
  toggle('distracted')
  toggle('asleep')
  expect(result()).toContain('DC 15')
  expect(result()).toContain('Take 10 · -1')
  set('distance', 20)
  expect(result()).toContain('Take 20 · 8')
  set('distance', -1)
  expect(result()).toContain('nonnegative')
})

test('Detection review · Search checks within ten feet preserve the open-ended DC', () => {
  const { result, set } = open('Search')
  set('distance', 10)
  for (const [i, text] of ['DC 10', 'DC 20', 'DC 25+'].entries()) {
    set('task', i)
    expect(result()).toContain(text)
  }
  set('distance', 11)
  expect(result()).toContain('Move within')
})
