// @vitest-environment jsdom
import React from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { CharacterSheet } from './character-sheet.jsx'
import { sampleCharacter } from '../sample.js'
import { takeDose } from '../../../../packages/rules/chem-effects.js'

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function (returnValue = '') {
      this.open = false
      this.returnValue = returnValue
      this.dispatchEvent(new Event('close'))
    }
  }
})

function session() {
  const sheet = render(<CharacterSheet key="initial" />)
  const press = label => click(sheet.querySelector('[aria-label="' + label + '"]'))
  const field = (name, index = 0) => sheet.querySelectorAll('dialog [name="' + name + '"]')[index]
  const save = () => click(sheet.querySelector('dialog [type=submit]'))
  const stat = label => [...sheet.querySelectorAll('.overview-row-summary')].find(row =>
    [...row.querySelectorAll('span')].some(span => span.textContent === label)).querySelector('strong').textContent
  function add(effects, { active = true } = {}) {
    press('Add condition')
    changeValue(field('name'), 'Fog')
    changeValue(field('description'), 'Until the wind picks up.')
    if (!active) click(field('active'))
    Object.entries(effects).forEach(([target, amount], index) => {
      click(field('addModifier'))
      changeValue(field('target', index), target)
      changeValue(field('amount', index), String(amount))
    })
    save()
    expect(sheet.querySelector('dialog')).toBeNull()
  }
  return { sheet, press, field, stat, save, add }
}

test('custom conditions persist, stack across roll targets, update in place and toggle off', () => {
  const { sheet, press, field, stat, save, add } = session()
  add({ 'skill.spot.check': -2, 'movement.speed': -5, 'roll.all': -1, 'roll.d20': 2 })
  render(<CharacterSheet key="reload" />)
  expect(sheet.querySelector('.condition-chip').textContent).toContain('Until the wind picks up.')
  expect(stat('Speed')).toBe('25 ft')
  expect(stat('Reflex')).toBe('+4')
  changeValue(sheet.querySelector('#preview-query'), 'Spot')
  expect(sheet.querySelector('.skill-row summary b').textContent).toBe('−1')
  press('Roll Spot')
  expect(sheet.querySelector('.roll-entry').textContent).toContain('Fog−2Fog−1Fog+2')
  expect(sheet.querySelector('[aria-label="Roll Club damage"]').textContent).toBe('Damage 1d6+1')
  press('Edit Fog')
  changeValue(field('amount'), '-3')
  save()
  expect(sheet.querySelectorAll('.condition-chip')).toHaveLength(1)
  expect(sheet.querySelector('.skill-row summary b').textContent).toBe('−2')
  press('Toggle Fog')
  expect(stat('Speed')).toBe('30 ft')
  expect(sheet.querySelector('.skill-row summary b').textContent).toBe('+0')
  expect(sheet.querySelector('.roll-entry').textContent).toContain('Fog−2')
})

test('resource changes reverse only the active adjustment after spending and editing', () => {
  const { sheet, press, field, stat, save, add } = session()
  add({ 'stat.max-hp': 3, 'stat.current-hp': -1, 'stat.action-points': 2, 'stat.reputation': -3 })
  expect(stat('Max HP')).toBe('27')
  expect(stat('Current HP')).toBe('20')
  expect(stat('Reputation')).toBe('−2')
  expect(stat('Action Points')).toBe('6')
  for (const [key, value] of [['hp', '18'], ['actionPoints', '5']]) {
    const input = sheet.querySelector('#edit-' + key)
    changeValue(input, value)
    click(input.form.querySelector('[type=submit]'))
  }
  press('Edit Fog')
  changeValue(field('amount'), '4')
  save()
  expect(stat('Current HP')).toBe('19')
  press('Toggle Fog')
  expect(sheet.querySelector('#edit-hp').value).toBe('16')
  expect(sheet.querySelector('#edit-actionPoints').value).toBe('3')
  expect(stat('Current HP')).toBe('16')
  expect(stat('Action Points')).toBe('3')
  expect(stat('Max HP')).toBe('24')
  for (let cycle = 0; cycle < 2; cycle++) {
    press('Toggle Fog')
    expect(stat('Current HP')).toBe('19')
    expect(stat('Action Points')).toBe('5')
    press('Toggle Fog')
    expect(stat('Current HP')).toBe('16')
    expect(stat('Action Points')).toBe('3')
  }
})

test('save for later, edit while off and reapply the updated modifiers across reloads', () => {
  const { sheet, press, field, stat, save, add } = session()
  const toggle = () => sheet.querySelector('[role="switch"][aria-label="Toggle Fog"]')
  const roll = () => {
    click(sheet.querySelector('.general-roller button'))
    return sheet.querySelector('.roll-entry').textContent
  }
  add({ 'movement.speed': -5, 'roll.custom': -3 }, { active: false })
  expect(toggle().getAttribute('aria-checked')).toBe('false')
  expect(stat('Speed')).toBe('30 ft')
  expect(roll()).not.toContain('Fog')
  press('Edit Fog')
  changeValue(field('amount'), '-10')
  save()
  expect(stat('Speed')).toBe('30 ft')
  render(<CharacterSheet key="inactive" />)
  expect(toggle().getAttribute('aria-checked')).toBe('false')
  click(toggle())
  expect(toggle().getAttribute('aria-checked')).toBe('true')
  expect(stat('Speed')).toBe('20 ft')
  expect(roll()).toContain('Fog−3')
  render(<CharacterSheet key="active" />)
  expect(stat('Speed')).toBe('20 ft')
  click(toggle())
  expect(roll()).not.toContain('Fog')
  render(<CharacterSheet key="off-again" />)
  expect(stat('Speed')).toBe('30 ft')
  expect(toggle().getAttribute('aria-checked')).toBe('false')
})

test('pre-toggle saves start active and remain saved when switched off for one roster member', () => {
  const legacy = { id: 'old', kind: 'custom', name: 'Fog', effects: [{ op: 'add', target: 'movement.speed', value: -5 }] }
  const characters = ['one', 'two'].map(id => ({
    ...sampleCharacter, created: true, name: id, id, conditions: id === 'one' ? [legacy] : [],
  }))
  localStorage.setItem('d20-modern-fallout-created-v1', JSON.stringify({ activeId: 'one', characters }))
  const { sheet, press, stat } = session()
  const switchTo = id => changeValue(sheet.querySelector('.creation-entry select'), id)
  expect(stat('Speed')).toBe('25 ft')
  press('Toggle Fog')
  switchTo('two')
  expect(sheet.querySelector('[aria-label="Toggle Fog"]')).toBeNull()
  render(<CharacterSheet key="reload-roster" />)
  switchTo('one')
  expect(stat('Speed')).toBe('30 ft')
  press('Toggle Fog')
  expect(stat('Speed')).toBe('25 ft')
})

test('a saved note can be switched off, reused and permanently deleted with confirmation', () => {
  const { sheet, press, add } = session()
  add({})
  press('Toggle Fog')
  render(<CharacterSheet key="note-off" />)
  press('Toggle Fog')
  expect(sheet.querySelector('.condition-chip').textContent).toContain('Until the wind picks up.')
  press('Delete Fog')
  click(sheet.querySelector('dialog .creation-option-header button'))
  expect(sheet.querySelector('[aria-label="Toggle Fog"]').getAttribute('aria-checked')).toBe('true')
  press('Delete Fog')
  press('Confirm deletion of Fog')
  render(<CharacterSheet key="note-deleted" />)
  expect(sheet.querySelector('[aria-label="Toggle Fog"]')).toBeNull()
})

test('check-only modifiers leave ability scores and linked skills intact and custom dice use applicable targets', () => {
  const { sheet, press, stat, add } = session()
  add({ 'ability.INT.check': 3, 'roll.custom': 4, 'roll.d20': -1 })
  expect(stat('Intelligence (INT)')).toBe('14 (+2)')
  expect(sheet.querySelector('.skill-row summary b').textContent).toBe('+5')
  press('Roll Intelligence')
  expect(sheet.querySelector('.roll-entry').textContent).toContain('Fog+3Fog−1')
  const form = sheet.querySelector('.general-roller')
  click(form.querySelector('button'))
  expect(sheet.querySelector('.roll-entry').textContent).toContain('Fog+4Fog−1')
  changeValue(form.querySelector('input'), '2d6')
  click(form.querySelector('button'))
  expect(sheet.querySelector('.roll-entry').textContent).not.toContain('Fog−1')
})

test('automatic healing receives global and specific adjustments once', () => {
  const roll = vi.fn(() => 1)
  const conditions = [{ name: 'Fog', kind: 'custom', effects: ['roll.all', 'roll.healing'].map(target =>
    ({ target, op: 'add', value: -1 })) }]
  takeDose({ ...sampleCharacter, conditions }, { name: 'Test', id: 'test', instantEffects: [
    { target: 'hp.current', value: { op: 'roll', args: ['1d6'] } },
  ] }, roll)
  expect(roll).toHaveBeenCalledWith(expect.objectContaining({ modifier: -2, minimum: 0 }))
})
