// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { click, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Gear } from './gear.jsx'

test('shows carried weight, linked equipment and free-form inventory', () => {
  const onNavigate = vi.fn()
  const sheet = render(<Gear character={sampleCharacter} onNavigate={onNavigate} />)
  const findRow = label => [...sheet.querySelectorAll('details')]
    .find(row => row.querySelector('summary span')?.textContent === label)
  const weight = findRow('Carried weight')
  const jacket = findRow('Leather jacket')
  const rations = findRow('Field rations')
  expect(weight.querySelector('summary span').textContent).toBe('Carried weight')
  expect(weight.querySelector('strong').textContent).toBe('9 lb')
  jacket.open = true
  click(jacket.querySelector('button'))
  expect(onNavigate).toHaveBeenCalledWith('combat', 'equipment-jacket', 'gear-row-legacy-1')
  expect(rations.querySelector('summary span').textContent).toBe('Field rations')
  expect(rations.querySelector('p').textContent).toBe('Free-form entry')
})
