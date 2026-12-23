// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { burstEffect } from '../../../packages/rules/burst-effect.js'

function open() {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  click(root.querySelector('.special-attacks summary'))
  const panel = root.querySelector('.burst-effect')
  click(panel.querySelector('summary'))
  return { panel, set: (key, value) => changeValue(panel.querySelector('[name=' + key + ']'), value) }
}

test('Burst effects · EMP separates shutdown, Reflex, stun and attachment damage (Future 67, 69)', () => {
  const { panel, set } = open()
  const hp = loadCharacter(localStorage).hp
  set('profile', 'EMP')
  expect(panel.textContent).toContain('No direct damage')
  set('target', 'Enhanced')
  set('attachments', '7')
  expect(panel.textContent).toContain('5d6 electricity')
  set('amount', '19')
  set('reflex', 'pass')
  set('fortitude', 'one')
  expect(panel.textContent).toContain('9 electricity')
  expect(panel.textContent).toContain('Stunned for 1d4 rounds')
  expect(panel.textContent).toContain('7 attachments')
  set('fortitude', 'pass')
  expect(panel.textContent).toContain('No stun')
  expect(panel.textContent).toContain('shut down until repaired')
  set('attachments', '1')
  set('amount', '5')
  set('reflex', 'fail')
  set('fortitude', 'one')
  set('attachments', '3')
  expect(panel.querySelector('[name=amount]').value).toBe('')
  expect(panel.querySelector('[name=fortitude]').value).toBe('')
  expect(panel.querySelector('[name=reflex]').value).toBe('')
  set('target', 'Robot')
  expect(panel.querySelector('[name=fortitude]')).toBeNull()
  expect(panel.querySelector('[name=reflex]').value).toBe('')
  expect(panel.textContent).toContain('5d6 electricity')
  expect(loadCharacter(localStorage).hp).toBe(hp)
})

test('Burst effects · concussion immunity and radius, Fireflush and cumulative tangler hits', () => {
  const { panel, set } = open()
  expect(panel.textContent).toContain('10 ft burst')
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    click(panel.querySelector('button:not(.inline-roll)'))
    set('reflex', 'pass')
    expect(panel.textContent).toContain('2 nonlethal')
  } finally { random.mockRestore() }
  set('target', 'Mecha')
  expect(panel.textContent).toContain('No direct damage')
  set('profile', 'Fireflush')
  set('amount', '17')
  set('reflex', 'pass')
  expect(panel.textContent).toContain('8 fire')
  expect(panel.textContent).toContain('Flammable items ignite')
  expect(burstEffect({ profile: 'Fireflush', amount: 17, reflex: 'pass' },
    { feats: [{ name: 'Hit the Deck' }] }).direct.damage).toBe(4)
  set('profile', 'Tangler')
  set('dex', '12')
  set('hits', '5')
  expect(panel.textContent).not.toContain('Immobilized')
  set('hits', '6')
  expect(panel.textContent).toContain('Immobilized')
})
