// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { SkillModifiers } from './skill-modifiers.jsx'

test('validates each field and restores focus after cancel', () => {
  const onSave = vi.fn()
  const sheet = render(<SkillModifiers skill={{ name: 'Barter' }} entries={[]} onSave={onSave} />)
  const trigger = sheet.querySelector('.skill-modifiers-trigger')
  click(trigger)
  const source = sheet.querySelector('[name="source"]')
  expect(document.activeElement).toBe(source)
  changeValue(sheet.querySelector('[name="amount"]'), '1.5')
  click(sheet.querySelector('[type="submit"]'))
  expect([...sheet.querySelectorAll('[role="alert"]')].map(node => node.textContent)).toEqual([
    'Enter a source.',
    'Enter a signed whole number.',
  ])
  expect(document.activeElement).toBe(source)
  expect(onSave).not.toHaveBeenCalled()
  const cancel = [...sheet.querySelectorAll('button')].find(button => button.textContent === 'Cancel')
  click(cancel)
  expect(sheet.querySelector('form')).toBeNull()
  expect(document.activeElement).toBe(trigger)
})

test('undoes individual removal when two entries share a source label', () => {
  const entries = [{ source: 'Equipment', amount: 3 }, { source: 'Equipment', amount: -1 }]
  const onSave = vi.fn(() => 'Saved.')
  const sheet = render(<SkillModifiers skill={{ name: 'Barter' }} entries={entries} onSave={onSave} />)
  const trigger = sheet.querySelector('.skill-modifiers-trigger')
  click(trigger)
  click(sheet.querySelector('[aria-label="Remove Equipment, entry 2"]'))
  const undo = sheet.querySelector('[aria-label="Undo removal of Equipment, entry 2"]')
  expect(document.activeElement).toBe(undo)
  click(undo)
  expect(document.activeElement).toBe(sheet.querySelectorAll('[name="source"]')[1])
  click(sheet.querySelector('[type="submit"]'))
  expect(onSave).toHaveBeenCalledExactlyOnceWith(entries)
  expect(document.activeElement).toBe(trigger)
})
