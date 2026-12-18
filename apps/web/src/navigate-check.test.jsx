// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'

function open(background) {
  saveCharacter(localStorage, { ...sampleCharacter, background, created: true, id: 'navigator' })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  changeValue(root.querySelector('#skill-search'), 'Navigate')
  const panel = root.querySelector('.navigate-check')
  click(panel.closest('.skill-row').querySelector('summary'))
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name=' + key + ']')
  return { field, set: (key, value) => changeValue(field(key), String(value)),
    status: () => panel.querySelector('[role=status]').textContent }
}

test('Navigate review · duration, recovery and Tribal home territory', () => {
  const { field, set, status } = open('Tribal')
  for (const [index, dc] of [20, 22, 25, 28].entries()) {
    set('duration', index)
    expect(status()).toContain('DC ' + dc)
    set('total', dc)
    expect(status()).toContain('Best reasonable')
    set('total', dc - 5)
    expect(status()).toContain('Double travel')
    set('total', dc - 6)
    expect(status()).toContain('Lost halfway')
  }
  set('recovery', 19)
  expect(status()).toContain('retry')
  set('failures', 3)
  set('recovery', 20)
  expect(status()).toContain('plus 1.5 days')
  click(field('home'))
  set('total', 1)
  expect(status()).toContain('prevents getting lost')
  expect(field('recovery')).toBeNull()
  set('mode', 'Starship')
  click(field('sensors'))
  set('total', 1)
  expect(status()).toContain('Lost halfway')
})

test('Navigate review · course exceptions, sensors, position and branches', () => {
  const { field, set, status } = open('Wastelander')
  expect(field('home')).toBeNull()
  set('mode', 'Starship')
  expect(status()).toContain('Class II')
  click(field('route'))
  expect(status()).toContain('No course check')
  click(field('route'))
  click(field('sensors'))
  set('duration', 3)
  expect(status()).toContain('DC 28')
  set('mode', 'Position')
  expect(status()).toContain('DC 15')
  set('mode', 'Branch')
  expect(status()).toContain('DC 20')
})
