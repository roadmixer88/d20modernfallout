// @vitest-environment jsdom
import React, { act } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { initialDraft, creationContext } from '../character-creation.js'
import { SkillSpecialization } from './skill-specialization.jsx'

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

function edit(field, changes) {
  const draft = { ...initialDraft, className: 'Smart', talent: 'Savant', traits: ['Tech Wizard'],
    age: '25', background: 'Reaver', ...changes }
  const context = creationContext(draft)
  const update = vi.fn()
  const page = render(<SkillSpecialization draft={draft} context={context} update={update} field={field} />)
  const trigger = page.querySelector('button')
  click(trigger)
  const dialog = page.querySelector('dialog')
  const radio = name => dialog.querySelector('[aria-label="' + name + '"]')
  return { context, page, trigger, dialog, update, radio, search: dialog.querySelector('[type=search]'),
    apply: dialog.querySelector('.creation-primary'), footer: dialog.querySelector('.class-selection') }
}

// Core Rulebook PDF pp. 27, 30. Fallout d20 Rules PDF pp. 12, 16, 22.
test.each([
  ['Smart', 'Savant', '+1 Savant'],
  ['Dedicated', 'Skill Emphasis', '+3 Skill Emphasis'],
])('compares %s skill bonuses, filters without losing a choice and cancels', (className, talent, effect) => {
  const { search, apply, radio, dialog, footer, trigger, update } = edit('talentOption', { className, talent })
  expect(document.activeElement).toBe(search)
  expect(apply.disabled).toBe(true)
  changeValue(search, 'Intelligence')
  expect(radio('Climb')).toBeNull()
  click(radio('Repair'))
  expect(footer.textContent).toContain(effect)
  const row = radio('Repair').closest('.option-row')
  click(row.querySelector('summary'))
  expect(row.textContent).toContain('Jury-rigging only')
  expect(row.textContent).toContain('Core Rulebook.pdf')
  changeValue(search, 'No match')
  expect(footer.textContent).toContain('Repair')
  act(() => dialog.close())
  expect(update).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(trigger)
})

test('Smarty Pants previews changes to both purchases without overwriting them', () => {
  const { radio, footer, update, apply } = edit('talentOption', { talent: 'Smarty Pants 1', talentOption: 'Climb',
    ranks: { 'core.skill.climb': 4, 'core.skill.balance': 1 } })
  click(radio('Balance'))
  expect(footer.textContent).toContain('Class skill (Smarty Pants)')
  expect(footer.textContent).not.toContain('Skill points spent')
  expect(footer.textContent).toContain('Climb · Adjust 4 purchased ranks')
  expect(update).not.toHaveBeenCalled()
  click(apply)
  expect(update).toHaveBeenCalledWith({ talentOption: 'Balance' })
})

test('Reaver grants three ranks, keeps excess purchases available for correction and stages only INT skills', () => {
  const { radio, apply, footer, update } = edit('reaverSkill', { ranks: { 'core.skill.repair': 3 } })
  expect(radio('Climb')).toBeNull()
  click(radio('Repair'))
  expect(footer.textContent).toContain('3 granted by Reaver')
  expect(footer.textContent).toContain('Purchase limit 1')
  click(apply)
  expect(update).toHaveBeenCalledWith({ reaverSkill: 'Repair' })
})

test('Tech Wizard exposes a stale skill and allows keyboard replacement from eligible options', () => {
  const { page, radio, context, dialog, update, footer, apply } = edit('techWizardSkill',
    { background: 'Wastelander', techWizardSkill: 'Computer Use' })
  expect(page.textContent).toContain('Unavailable')
  expect(radio('Computer Use')).toBeNull()
  expect(dialog.querySelectorAll('[type=radio]')).toHaveLength(context.techWizardSkills.length)
  expect(apply.disabled).toBe(true)
  const choice = radio('Disable Device')
  click(choice)
  expect(footer.textContent).toContain('+2 Tech Wizard')
  act(() => choice.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' })))
  expect(document.activeElement).toBe(apply)
  click(apply)
  expect(update).toHaveBeenCalledWith({ techWizardSkill: 'Disable Device' })
})
