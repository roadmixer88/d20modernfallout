// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { EditField } from './edit-field.jsx'

test('labels the control and handles saving, canceling, validation feedback and focus', () => {
  const onEdit = vi.fn(() => ({ ok: false, message: 'Enter a whole number.' }))
  const sheet = render(<EditField field="hp" label="Current HP" value={0} type="number" required onEdit={onEdit} />)
  const control = sheet.querySelector('label').control
  expect(control.type).toBe('number')
  expect(control.required).toBe(true)
  expect(control.value).toBe('0')
  changeValue(control, '1.5')
  click(sheet.querySelector('[type="submit"]'))
  expect(onEdit).toHaveBeenCalledWith('hp', '1.5')
  expect(sheet.querySelector('[role="status"]').textContent).toBe('Enter a whole number.')
  click(sheet.querySelector('[type="reset"]'))
  expect(control.value).toBe('0')
  expect(document.activeElement).toBe(control)
  expect(sheet.querySelector('[role="status"]').textContent).toBe('Edit canceled.')
})

test('keeps markup inside a textarea as plain text', () => {
  const sheet = render(<EditField field="notes" label="Notes" value="</textarea>" type="textarea" />)
  expect(sheet.querySelector('textarea').value).toBe('</textarea>')
})
