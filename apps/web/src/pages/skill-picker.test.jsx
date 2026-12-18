// @vitest-environment jsdom
import React, { act } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { render, click, changeValue } from '../test-dom.js'
import { creationContext, initialDraft } from '../character-creation.js'
import { SkillPicker } from './skill-picker.jsx'

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function (value = '') {
      this.returnValue = value
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  }
})

function edit(changes = {}) {
  const draft = { ...initialDraft, age: '25', className: 'Strong', background: 'Wastelander',
    method: 'rolled', rolled: { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 },
    occupation: 'Military', occupationSkills: ['Climb', 'Demolitions'], ...changes }
  const update = vi.fn()
  const page = render(<SkillPicker draft={draft} context={creationContext(draft)} update={update} />)
  const trigger = page.querySelector('button')
  click(trigger)
  const dialog = page.querySelector('dialog')
  const find = label => dialog.querySelector('[aria-label="' + label + '"]')
  return { update, trigger, dialog, find, search: find('Filter skills'), filter: dialog.querySelector('.rank-filters select') }
}

test('filters preserve grants and competence bonuses, and a disappearing assigned row restores focus', () => {
  const { find, filter, search, update, trigger, dialog } = edit({ ranks: { 'core.skill.balance': 1 } })
  changeValue(search, 'dex')
  expect(find('Balance purchased ranks')).toBeTruthy()
  expect(find('Climb purchased ranks')).toBeNull()
  changeValue(search, '')
  changeValue(filter, 'cross')
  expect(find('Balance purchased ranks').value).toBe('1')
  expect(find('Climb purchased ranks')).toBeNull()
  changeValue(filter, 'class')
  expect(find('Balance purchased ranks')).toBeNull()
  expect(find('Climb purchased ranks')).toBeTruthy()
  changeValue(filter, 'assigned')
  expect(find('Climb purchased ranks').value).toBe('0')
  expect(find('Spend one point on Survival').disabled).toBe(true)
  expect(dialog.textContent).toContain('3 granted by Wastelander')
  const refund = find('Refund one point from Balance')
  refund.focus()
  click(refund)
  expect(find('Balance purchased ranks')).toBeNull()
  expect(document.activeElement).toBe(search)
  act(() => dialog.close())
  expect(update).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(trigger)
})

test('hidden invalid and unavailable ranks can be located and repaired without losing other purchases', () => {
  const { dialog, search, find, update } = edit({ background: 'Vault Dweller',
    ranks: { 'core.skill.demolitions': 4, 'core.skill.balance': 4, 'core.skill.jump': 2 } })
  changeValue(search, 'jump')
  expect(find('Balance purchased ranks')).toBeNull()
  const attention = dialog.querySelector('.rank-count button')
  expect(attention.textContent).toContain('2 need attention')
  click(attention)
  expect(search.value).toBe('')
  expect(find('Balance purchased ranks').getAttribute('aria-invalid')).toBe('true')
  click(dialog.querySelector('.rank-unavailable button'))
  click(find('Reduce Balance to 2 ranks'))
  expect(dialog.querySelector('.rank-count button')).toBeNull()
  click(dialog.querySelector('.creation-primary'))
  expect(update).toHaveBeenCalledWith({ ranks: { 'core.skill.demolitions': 0, 'core.skill.balance': 2, 'core.skill.jump': 2 } })
})

test('an inherited overspend permits refunds but blocks new purchases until points are available', () => {
  const { find, dialog } = edit({ ranks: { 'core.skill.balance': 2, 'core.skill.climb': 4,
    'core.skill.demolitions': 4, 'core.skill.jump': 4, 'core.skill.hide': 1, 'core.skill.tumble': 2 } })
  expect(dialog.textContent).toContain('1 over budget')
  expect(find('Spend one point on Hide').disabled).toBe(true)
  expect(find('Hide purchased ranks').querySelector('option[value="2"]').disabled).toBe(true)
  click(find('Refund one point from Balance'))
  expect(find('Spend one point on Hide').disabled).toBe(true)
  click(find('Refund one point from Balance'))
  expect(find('Spend one point on Hide').disabled).toBe(false)
})

test('removing and restoring a prerequisite updates the warning without changing the feat', () => {
  const { dialog, find, search, update } = edit({ className: 'Dedicated', featOne: 'Surgery',
    ranks: { 'core.skill.treat-injury': 4 } })
  expect(dialog.querySelector('.rank-warnings')).toBeNull()
  click(find('Refund one point from Treat Injury'))
  changeValue(search, 'jump')
  expect(dialog.querySelector('.rank-warnings').textContent).toContain('Surgery')
  click(dialog.querySelector('.rank-count button'))
  click(find('Spend one point on Treat Injury'))
  expect(dialog.querySelector('.rank-warnings')).toBeNull()
  expect(update).not.toHaveBeenCalled()
})
