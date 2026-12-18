// @vitest-environment jsdom
import React, { act } from 'react'
import { test, expect } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { click, changeValue, render } from './test-dom.js'
import { carrierLoad } from '../../../packages/rules/carrier-load.js'

test('Carrier load · transfer and retrieve a stack while checking one temporary manifest', async () => {
  const inventory = [{ id: 'rope', name: 'Rope', quantity: 3, weight: '2.5 lb' },
    { id: 'box', name: 'Box', quantity: 1, carryStatus: 'stored' },
    { id: 'proto', name: 'Stun grenade', quantity: 1, carryStatus: 'stored',
      prototypeGrenade: { model: 'Stun grenade', designation: 'Beacon', approved: true } }]
  saveCharacter(localStorage, { ...sampleCharacter, id: 'cargo', created: true, inventory })
  async function gear(key) {
    const root = render(<CharacterSheet key={key} />)
    await act(async () => changeValue(root.querySelector('#section'), 'gear'))
    const panel = root.querySelector('.carrier-load')
    click(panel.querySelector('summary'))
    return { panel, carry: root.querySelector('[aria-label="Carry status for Rope"]') }
  }
  const { panel, carry } = await gear('initial')
  expect(panel.textContent).toContain('Stun grenade · Beacon')
  changeValue(carry, 'stored')
  expect(loadCharacter(localStorage).carriedWeight[1]).toBe('0 lb')
  const [capacity, other, rope, box] = panel.querySelectorAll('input')
  changeValue(capacity, '9')
  changeValue(other, '1.5')
  click(rope)
  expect(panel.textContent).toContain('load 9 lb · 0 lb remaining')
  click(box)
  expect(panel.textContent).toContain('Missing weight')
  expect(panel.textContent).not.toContain('remaining')
  changeValue(capacity, '8.5')
  expect(panel.textContent).toContain('0.5 lb over capacity')
  changeValue(carry, 'carried')
  changeValue(carry, 'stored')
  expect(panel.querySelector('input[type="checkbox"]').checked).toBe(false)
  const next = await gear('reload')
  expect(next.carry.value).toBe('stored')
  expect(next.panel.querySelector('input:checked')).toBeNull()
  changeValue(next.carry, 'carried')
  expect(loadCharacter(localStorage).carriedWeight[1]).toBe('7.5 lb')
})

test('Carrier load · partial ammunition weight and fractional boundaries', () => {
  const row = { weight: '0.1 lb', quantity: 2, carryStatus: 'stored' }
  expect(carrierLoad([row], '0.3', '0.1').remaining).toBe(0)
  expect(carrierLoad([{ ...row, loaded: 2, futureLoad: {} }], '1', '0').remaining).toBeNull()
  expect(carrierLoad([row], '1', '-1')).toBeUndefined()
})
