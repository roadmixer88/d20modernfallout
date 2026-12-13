// @vitest-environment jsdom
import React from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { CustomCondition } from './custom-condition.jsx'

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  }
})

const targets = [
  { group: 'Skills', target: 'skill.spot.check', label: 'Spot' },
  { group: 'Stats', target: 'movement.speed', label: 'Speed (ft)' },
]
const condition = {
  name: 'Fog', description: 'Until dawn',
  effects: [{ op: 'add', target: 'skill.spot.check', value: -2 }],
}

function open(existing) {
  const onSave = vi.fn(() => ({ ok: true }))
  const page = render(<CustomCondition condition={existing} targets={targets} onSave={onSave} />)
  const trigger = page.querySelector('[aria-haspopup="dialog"]')
  click(trigger)
  const field = (name, index = 0) => page.querySelectorAll(`[name="${name}"]`)[index]
  const press = text => click([...page.querySelectorAll('dialog button')].find(button => button.textContent === text))
  return { page, trigger, onSave, field, press, save: () => press('Save condition') }
}

test('creates a note without modifiers and restores focus after saving', () => {
  const { page, field, trigger, save, onSave } = open()
  expect(document.activeElement).toBe(field('name'))
  changeValue(field('name'), '   ')
  save()
  expect(onSave).not.toHaveBeenCalled()
  expect(page.querySelector('[role=alert]').textContent).toContain('name')
  changeValue(field('name'), '  Drizzle ')
  changeValue(field('description'), 'Ends at noon. ')
  save()
  expect(onSave).toHaveBeenCalledWith({ name: 'Drizzle', description: 'Ends at noon.', effects: [], active: true })
  expect(page.querySelector('dialog')).toBeNull()
  expect(document.activeElement).toBe(trigger)
})

test('groups targets, validates amounts and duplicates, then saves all changes together', () => {
  const { page, field, press, save, onSave } = open(condition)
  press('Add modifier')
  expect(document.activeElement).toBe(field('target', 1))
  expect([...field('target').querySelectorAll('optgroup')].map(group => group.label)).toEqual(['Skills', 'Stats'])
  save()
  expect(field('target', 1).getAttribute('aria-invalid')).toBe('true')
  changeValue(field('target', 1), 'skill.spot.check')
  save()
  expect(page.querySelector('[role=alert]').textContent).toContain('Combine')
  changeValue(field('target', 1), 'movement.speed')
  for (const amount of ['', '0', '1.5', '2e3', '9007199254740992']) {
    changeValue(field('amount', 1), amount)
    save()
    expect(document.activeElement).toBe(field('amount', 1))
    expect(onSave).not.toHaveBeenCalled()
  }
  changeValue(field('amount', 1), '+5')
  changeValue(field('amount'), '−3')
  save()
  expect(onSave).toHaveBeenCalledWith({ ...condition, effects: [
    { op: 'add', target: 'skill.spot.check', value: -3 },
    { op: 'add', target: 'movement.speed', value: 5 },
  ] })
})

test('discards cancelled edits, supports removal, and allows retry after a save error', () => {
  const { page, trigger, field, press, save, onSave } = open(condition)
  changeValue(field('name'), 'Changed')
  press('Cancel')
  expect(onSave).not.toHaveBeenCalled()
  click(trigger)
  expect(field('name').value).toBe('Fog')
  press('Remove')
  expect(document.activeElement).toBe(field('addModifier'))
  onSave.mockReturnValueOnce({ ok: false, message: 'Try again.' })
  save()
  expect(page.querySelector('[role=alert]').textContent).toBe('Try again.')
  save()
  expect(onSave).toHaveBeenLastCalledWith({ ...condition, effects: [] })
  expect(condition.effects).toHaveLength(1)
})
