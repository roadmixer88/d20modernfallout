// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { Weather } from './views/weather.jsx'

test('Weather uses one Survival bonus per person and shares only the severe weather benefit (Core pp. 75, 214)', () => {
  const roll = vi.fn(() => 17)
  const root = render(<Weather character={sampleCharacter} onRoll={roll} />)
  click(root.querySelector('summary'))
  click(root.querySelector('button'))
  expect(roll).toHaveBeenCalledWith(expect.objectContaining({ targets: expect.arrayContaining(['skill.survival.check']) }))
  click(root.querySelector('input[type=checkbox]'))
  expect(root.textContent).toContain('Share +2 with up to 2 allies')
  const save = () => { click(root.querySelector('.roll-button')); return roll.mock.lastCall[0] }
  expect(save().modifier).toBe(8)
  const [movement, shared] = root.querySelectorAll('select')
  changeValue(movement, 'stationary')
  expect(root.textContent).toContain('Share +4')
  changeValue(movement, 'fast')
  expect(root.textContent).not.toContain('Share +')
  changeValue(root.querySelector('input[type=number]'), '14')
  expect(save().modifier).toBe(4)
  changeValue(shared, '2')
  expect(save().modifier).toBe(6)
})
